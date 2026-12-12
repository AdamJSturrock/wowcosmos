-- Who's That Raid Boss?! — Live Guild / Party / Raid Queue Ladder & Chat Sharing
-- Uses WoW's native Addon Messaging API (prefix "WTRB1") to sync live quiz scores
-- among guildmates and group members waiting in queues together.

local _, NS = ...
local WTRB = NS.Addon
local Comms = {}
WTRB.GuildComms = Comms

local PREFIX = "WTRB1"
Comms.entries = {} -- [character-realm] = { name, score, streak, variant, rank, ts }
local LADDER_TTL_SEC = 7 * 86400

local function NormalizeName(name)
  if not name or name == "" then return "Champion" end
  local character, realm = name:match("^([^%-]+)%-(.+)$")
  if not realm then return name end
  return character .. "-" .. realm:gsub("[%s%-]", "")
end

local function MyName()
  local name, realm
  if UnitFullName then name, realm = UnitFullName("player") end
  name = name or (UnitName and UnitName("player")) or "Champion"
  if name:find("-", 1, true) then return NormalizeName(name) end
  if not realm or realm == "" then
    realm = (GetNormalizedRealmName and GetNormalizedRealmName()) or (GetRealmName and GetRealmName())
  end
  return NormalizeName(realm and realm ~= "" and (name .. "-" .. realm) or name)
end

function Comms:Init()
  if C_ChatInfo and C_ChatInfo.RegisterAddonMessagePrefix then
    pcall(C_ChatInfo.RegisterAddonMessagePrefix, PREFIX)
  elseif RegisterAddonMessagePrefix then
    pcall(RegisterAddonMessagePrefix, PREFIX)
  end

  self.entries = {}
  local me = MyName()
  if WTRB.db and type(WTRB.db.guildLadder) == "table" then
    local cutoff = time() - LADDER_TTL_SEC
    for name, record in pairs(WTRB.db.guildLadder) do
      if type(record) == "table" and (tonumber(record.ts) or 0) >= cutoff then
        local key = NormalizeName(name)
        record.name = key
        record.isSelf = key == me
        self.entries[key] = record
      else
        WTRB.db.guildLadder[name] = nil
      end
    end
  end

  if not self.entries[me] and WTRB.db then
    local best = self:GetBestPersonalScore()
    self.entries[me] = {
      name = me,
      score = best.score,
      streak = WTRB.db.bestStreak or 0,
      variant = best.variant or WTRB.db.variant or "raid-boss",
      rank = best.rank or "Raider",
      ts = time(),
      isSelf = true,
    }
  end
end

function Comms:GetBestPersonalScore()
  local best = { score = 0 }
  if WTRB.db and type(WTRB.db.highScores) == "table" then
    for key, rec in pairs(WTRB.db.highScores) do
      local score = type(rec) == "table" and tonumber(rec.score)
      if score and score > best.score then
        best = { score = score, rank = rec.rank, variant = tostring(key):match("^([^:]+):") }
      end
    end
  end
  return best
end

function Comms:RecordEntry(senderName, score, streak, variant, rank, isSelf)
  local me = MyName()
  local name = isSelf and me or NormalizeName(senderName)
  local now = time()
  local prev = self.entries[name]
  if prev and name ~= me and (tonumber(prev.ts) or 0) < now - LADDER_TTL_SEC then prev = nil end
  score = tonumber(score) or 0
  streak = tonumber(streak) or 0
  local rec = {
    name = name,
    score = score,
    streak = math.max(streak, prev and (tonumber(prev.streak) or 0) or 0),
    variant = variant or "raid-boss",
    rank = rank or "Raider",
    ts = now,
    isSelf = name == me,
  }
  if prev and (tonumber(prev.score) or 0) >= score then
    rec.score = tonumber(prev.score) or 0
    rec.variant = prev.variant or rec.variant
    rec.rank = prev.rank or rec.rank
  end
  self.entries[name] = rec
  if WTRB.db and WTRB.db.guildLadder then
    WTRB.db.guildLadder[name] = rec
  end
  WTRB:Fire("LADDER_UPDATED")
end

local function IsInInstanceGroup()
  if IsInGroup and LE_PARTY_CATEGORY_INSTANCE then
    local ok, res = pcall(IsInGroup, LE_PARTY_CATEGORY_INSTANCE)
    if ok and res then return true end
  end
  return false
end

local function SendAddonSafe(payload, channel)
  if WTRB.QueueCompanion and WTRB.QueueCompanion.IsAddonCommsRestricted and WTRB.QueueCompanion:IsAddonCommsRestricted() then
    return
  end
  if C_ChatInfo and C_ChatInfo.SendAddonMessage then
    pcall(C_ChatInfo.SendAddonMessage, PREFIX, payload, channel)
  elseif SendAddonMessage then
    pcall(SendAddonMessage, PREFIX, payload, channel)
  end
end

function Comms:BroadcastScore(score, streak, variant, rank)
  self:RecordEntry(MyName(), score, streak, variant, rank, true)

  if not WTRB.db or not WTRB.db.shareGuildScores then return end
  if WTRB.QueueCompanion and WTRB.QueueCompanion.IsAddonCommsRestricted and WTRB.QueueCompanion:IsAddonCommsRestricted() then
    return
  end
  if not ((C_ChatInfo and C_ChatInfo.SendAddonMessage) or SendAddonMessage) then return end

  local payload = string.format("S|%d|%d|%s|%s",
    math.floor(tonumber(score) or 0),
    math.floor(tonumber(streak) or 0),
    tostring(variant or "raid-boss"),
    tostring(rank or "Raider")
  )

  if IsInGuild and IsInGuild() then
    SendAddonSafe(payload, "GUILD")
  end
  if IsInInstanceGroup() then
    SendAddonSafe(payload, "INSTANCE_CHAT")
  elseif IsInRaid and IsInRaid() then
    SendAddonSafe(payload, "RAID")
  elseif IsInGroup and IsInGroup() then
    SendAddonSafe(payload, "PARTY")
  end
end

function Comms:GetSortedLadder(limit)
  local list = {}
  local cutoff = time() - LADDER_TTL_SEC
  for name, rec in pairs(self.entries) do
    if rec.isSelf or (tonumber(rec.ts) or 0) >= cutoff then
      table.insert(list, rec)
    else
      self.entries[name] = nil
      if WTRB.db and WTRB.db.guildLadder then WTRB.db.guildLadder[name] = nil end
    end
  end

  -- If solo or small guild, include friendly Lore Rival benchmarks so the ladder always feels alive
  if #list < 4 and WTRB.Data and WTRB.Data.Rivals then
    local rivalBench = {
      { name = "Brann (Rival)",   score = 4850, streak = 5, rank = "Heroic Raider",      isRival = true },
      { name = "Chromie (Rival)", score = 6200, streak = 7, rank = "Ahead of the Curve", isRival = true },
      { name = "Khadgar (Rival)", score = 7450, streak = 9, rank = "Cutting Edge",       isRival = true },
      { name = "Cho (Rival)",     score = 5400, streak = 6, rank = "Ahead of the Curve", isRival = true },
    }
    for i = 1, #rivalBench do
      if #list >= 5 then break end
      table.insert(list, rivalBench[i])
    end
  end

  table.sort(list, function(a, b)
    if (a.score or 0) ~= (b.score or 0) then
      return (a.score or 0) > (b.score or 0)
    end
    return (a.streak or 0) > (b.streak or 0)
  end)

  local out = {}
  for i = 1, math.min(limit or 6, #list) do
    out[i] = list[i]
  end
  return out
end

-- Share a clean match recap to active Warcraft chat (Instance -> Raid -> Party -> Guild -> Local)
function Comms:ShareMatchToChat(match)
  if not match then return end
  if WTRB.QueueCompanion and WTRB.QueueCompanion.IsAddonCommsRestricted and WTRB.QueueCompanion:IsAddonCommsRestricted() then
    WTRB:Print("Chat sharing is paused during boss encounters / Mythic+ runs.")
    return
  end
  local total = math.max(1, match.correct + match.wrong)
  local acc = match.correct / total
  local rankName = WTRB.Engine.ComputeRankTier(acc, match.difficultyId)
  local diff = WTRB.Engine.DIFFICULTIES[match.difficultyId] or WTRB.Engine.DIFFICULTIES.medium
  local vInfo = WTRB.Data.Variants[match.variantId] or { title = "Who's That Raid Boss?!" }

  local modeLabel = match.modeId == "daily"
    and ("Daily #" .. tostring(match.dailyNum))
    or (WTRB.Engine.MODES[match.modeId] and WTRB.Engine.MODES[match.modeId].label or "Quiz")

  local msg = string.format(
    "[%s] %s (%s): %d/%d · %d pts · Best Streak x%d · %s! (wowcosmos.com/boss-quiz)",
    vInfo.title, modeLabel, diff.label, match.correct, total, match.score, match.bestStreak, rankName
  )

  local channel = nil
  if IsInInstanceGroup() then
    channel = "INSTANCE_CHAT"
  elseif IsInRaid and IsInRaid() then
    channel = "RAID"
  elseif IsInGroup and IsInGroup() then
    channel = "PARTY"
  elseif IsInGuild and IsInGuild() then
    channel = "GUILD"
  end

  if channel and SendChatMessage then
    local ok, sent = pcall(SendChatMessage, msg, channel)
    if ok and sent ~= false then
      WTRB:Print("Shared your result to " .. channel .. " chat!")
    else
      WTRB:Print("Could not share to " .. channel .. " chat.")
    end
  else
    WTRB:Print(msg)
  end
end

local f = CreateFrame("Frame")
f:RegisterEvent("CHAT_MSG_ADDON")
f:SetScript("OnEvent", function(_, _, prefix, message, _, sender)
  if prefix ~= PREFIX or type(message) ~= "string" then return end
  local kind, sScore, sStreak, variant, rank = strsplit("|", message)
  if kind == "S" then
    local score = tonumber(sScore)
    local streak = tonumber(sStreak)
    if score and streak then
      Comms:RecordEntry(sender, score, streak, variant, rank, false)
    end
  end
end)

WTRB:On("PLAYER_READY", function()
  Comms:Init()
end)
