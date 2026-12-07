-- Who's That Raid Boss?! — Live Guild / Party / Raid Queue Ladder & Chat Sharing
-- Uses WoW's native Addon Messaging API (prefix "WTRB1") to sync live quiz scores
-- among guildmates and group members waiting in queues together.

local _, NS = ...
local WTRB = NS.Addon
local Comms = {}
WTRB.GuildComms = Comms

local PREFIX = "WTRB1"
Comms.entries = {} -- [shortName] = { name, score, streak, variant, rank, ts, isSelf }

local function ShortName(fullName)
  if not fullName then return "Champion" end
  local dash = string.find(fullName, "-", 1, true)
  return dash and string.sub(fullName, 1, dash - 1) or fullName
end

function Comms:Init()
  if C_ChatInfo and C_ChatInfo.RegisterAddonMessagePrefix then
    pcall(C_ChatInfo.RegisterAddonMessagePrefix, PREFIX)
  elseif RegisterAddonMessagePrefix then
    pcall(RegisterAddonMessagePrefix, PREFIX)
  end

  -- Seed from persisted guildLadder (keep recent 7 days)
  if WTRB.db and type(WTRB.db.guildLadder) == "table" then
    local cutoff = time() - 7 * 86400
    for k, v in pairs(WTRB.db.guildLadder) do
      if type(v) == "table" and (v.ts or 0) >= cutoff then
        self.entries[k] = v
      else
        WTRB.db.guildLadder[k] = nil
      end
    end
  end

  -- Ensure current player is present
  local me = ShortName(UnitName("player"))
  if not self.entries[me] and WTRB.db then
    self.entries[me] = {
      name = me,
      score = self:GetBestPersonalScore(),
      streak = WTRB.db.bestStreak or 0,
      variant = WTRB.db.variant or "raid-boss",
      rank = "Raider",
      ts = time(),
      isSelf = true,
    }
  end
end

function Comms:GetBestPersonalScore()
  local best = 0
  if WTRB.db and type(WTRB.db.highScores) == "table" then
    for _, rec in pairs(WTRB.db.highScores) do
      if type(rec) == "table" and (rec.score or 0) > best then
        best = rec.score
      end
    end
  end
  return best
end

function Comms:RecordEntry(senderName, score, streak, variant, rank, isSelf)
  local short = ShortName(senderName)
  local prev = self.entries[short]
  local nextScore = math.max(tonumber(score) or 0, prev and (prev.score or 0) or 0)
  local nextStreak = math.max(tonumber(streak) or 0, prev and (prev.streak or 0) or 0)

  local rec = {
    name = short,
    score = nextScore,
    streak = nextStreak,
    variant = variant or "raid-boss",
    rank = rank or "Raider",
    ts = time(),
    isSelf = isSelf or (short == ShortName(UnitName("player"))),
  }
  self.entries[short] = rec
  if WTRB.db and WTRB.db.guildLadder then
    WTRB.db.guildLadder[short] = rec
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
  local me = ShortName(UnitName("player"))
  self:RecordEntry(me, score, streak, variant, rank, true)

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
  for _, rec in pairs(self.entries) do
    table.insert(list, rec)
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
    pcall(SendChatMessage, msg, channel)
    WTRB:Print("Shared your result to " .. channel .. " chat!")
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
