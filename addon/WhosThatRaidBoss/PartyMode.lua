-- Who's That Raid Boss?! — Live In-Game Multiplayer Party Mode
-- Synchronizes 3D silhouette quiz lobbies, rounds, live standings, WHO'S IN THE LEAD
-- banners, and Mario Party-style Glory & Shame podium awards over WoW's
-- native Addon Messaging API (prefix "WTRB1", packet kind "P|...").
--
-- Compatible with Retail (Midnight 12.0.1 / TWW), Classic Era / WoW Forever (16001 / 11508),
-- TBC Classic (20505), and Mists of Pandaria Classic (50503) in pure Lua 5.1.

local _, NS = ...
local WTRB = NS.Addon
local Engine = WTRB.Engine

local Party = {}
WTRB.Party = Party

local PREFIX = "WTRB1"
local PROTO_VER = 1
local MAX_PAYLOAD = 240
local LOBBY_TTL_SEC = 90
local JOIN_TIMEOUT_SEC = 8
local ANSWER_DELIVERY_GRACE_SEC = 2
local HEARTBEAT_INTERVAL_SEC = 22
local REVEAL_HOLD_SEC = 5.5

Party.selectedChannel = nil
Party.selectedRounds = 5
Party.lobbies = {}        -- [gameId] = { gameId, host, channel, variant, diff, rounds, maxExpRank, locked, playerCount, names, lastSeen }
Party.session = nil       -- Active lobby / match state table
Party.toastedGames = {}   -- [gameId] = true
Party.dismissedGames = {} -- [gameId] = true
Party.lastPingAt = 0

Party.CHANNEL_LABELS = {
  INSTANCE_CHAT = "Instance",
  RAID          = "Raid",
  PARTY         = "Party",
  GUILD         = "Guild",
}

Party.CHANNEL_ORDER = { "INSTANCE_CHAT", "RAID", "PARTY", "GUILD" }

Party.AWARD_META = {
  SPD = {
    code = "SPD",
    title = "Speed Demon",
    tag = "GLORY",
    desc = "Fastest avg correct answer",
    isShame = false,
    r = 0.22, g = 0.92, b = 0.58,
  },
  BLD = {
    code = "BLD",
    title = "Bloodlust Active",
    tag = "GLORY",
    desc = "Longest hot answer streak",
    isShame = false,
    r = 1.00, g = 0.56, b = 0.16,
  },
  SNL = {
    code = "SNL",
    title = "Galaxy Brain Snail",
    tag = "GLORY",
    desc = "Slowest correct answer (still nailed it!)",
    isShame = false,
    r = 0.30, g = 0.84, b = 1.00,
  },
  LRJ = {
    code = "LRJ",
    title = "Leeroy Jenkins",
    tag = "SHAME",
    desc = "Fastest wrong answer — charged in blind!",
    isShame = true,
    r = 1.00, g = 0.34, b = 0.38,
  },
  AFK = {
    code = "AFK",
    title = "AFK at Summoning Stone",
    tag = "SHAME",
    desc = "Most timed-out rounds",
    isShame = true,
    r = 0.86, g = 0.62, b = 1.00,
  },
  FIR = {
    code = "FIR",
    title = "Standing in Fire",
    tag = "SHAME",
    desc = "Last place — move out of the bad!",
    isShame = true,
    r = 0.85, g = 0.52, b = 0.26,
  },
}

-- ── Pure Lua 5.1 & Classic/Forever Compatibility Helpers ────────────────────

local function ShortName(fullName)
  if not fullName or fullName == "" then return "Champion" end
  local dash = string.find(fullName, "-", 1, true)
  return dash and string.sub(fullName, 1, dash - 1) or fullName
end

local function MyName()
  return ShortName(UnitName and UnitName("player") or "Champion")
end

local function SanitizeToken(str)
  str = tostring(str or "")
  str = string.gsub(str, "[|,;:\r\n]", "")
  return str
end

-- Safe UTF-8 byte-boundary truncation (pure Lua 5.1, never splits multi-byte codepoints)
local function TruncateUtf8(str, maxBytes)
  str = tostring(str or "")
  if #str <= maxBytes then return str end
  local cut = maxBytes
  -- Walk back over UTF-8 continuation bytes (10xxxxxx = 128..191)
  while cut > 0 do
    local b = string.byte(str, cut)
    if not b or b < 128 or b >= 192 then
      break
    end
    cut = cut - 1
  end
  -- If the lead byte at `cut` starts a multi-byte sequence that would overflow maxBytes, drop it too
  if cut > 0 then
    local lead = string.byte(str, cut)
    local seqLen = 1
    if lead >= 240 then seqLen = 4
    elseif lead >= 224 then seqLen = 3
    elseif lead >= 192 then seqLen = 2 end
    if (cut + seqLen - 1) > maxBytes then
      cut = cut - 1
    end
  end
  return string.sub(str, 1, math.max(0, cut))
end

local function SplitStr(delim, str)
  if strsplit then
    return strsplit(delim, str)
  end
  local out = {}
  local start = 1
  local pos = string.find(str, delim, start, true)
  while pos do
    table.insert(out, string.sub(str, start, pos - 1))
    start = pos + #delim
    pos = string.find(str, delim, start, true)
  end
  table.insert(out, string.sub(str, start))
  return unpack(out)
end

local function SplitList(delim, str)
  local out = {}
  if not str or str == "" then return out end
  local start = 1
  local pos = string.find(str, delim, start, true)
  while pos do
    table.insert(out, string.sub(str, start, pos - 1))
    start = pos + #delim
    pos = string.find(str, delim, start, true)
  end
  table.insert(out, string.sub(str, start))
  return out
end

local function FormatNumber(n)
  local s = tostring(math.floor(tonumber(n) or 0))
  local left, num, right = string.match(s, "^([^%d]*%d)(%d*)(.-)$")
  if not left then return s end
  return left .. string.gsub(string.reverse(num), "(%d%d%d)", "%1,"):reverse() .. right
end

-- Lightweight timer scheduler with C_Timer fallback for oldest Classic clients
local pendingTimers = {}
local function DelayCall(delaySec, fn)
  if C_Timer and C_Timer.After then
    C_Timer.After(delaySec, fn)
    return
  end
  table.insert(pendingTimers, {
    fireAt = (GetTime and GetTime() or 0) + (delaySec or 0),
    fn = fn,
  })
end

local function RegisterPrefix()
  if C_ChatInfo and C_ChatInfo.RegisterAddonMessagePrefix then
    pcall(C_ChatInfo.RegisterAddonMessagePrefix, PREFIX)
  elseif RegisterAddonMessagePrefix then
    pcall(RegisterAddonMessagePrefix, PREFIX)
  end
end

local function IsInInstanceGroup()
  if IsInGroup and LE_PARTY_CATEGORY_INSTANCE then
    local ok, res = pcall(IsInGroup, LE_PARTY_CATEGORY_INSTANCE)
    if ok and res then return true end
  end
  return false
end

local function IsInHomeRaid()
  if IsInRaid then
    if LE_PARTY_CATEGORY_HOME then
      local ok, res = pcall(IsInRaid, LE_PARTY_CATEGORY_HOME)
      if ok then return res and true or false end
    end
    local ok, res = pcall(IsInRaid)
    if ok then return res and true or false end
  end
  return false
end

local function IsInHomeParty()
  if IsInGroup then
    if LE_PARTY_CATEGORY_HOME then
      local ok, res = pcall(IsInGroup, LE_PARTY_CATEGORY_HOME)
      if ok and res then return true end
    else
      local ok, res = pcall(IsInGroup)
      if ok and res then return true end
    end
  end
  return false
end

function Party:IsChannelAvailable(channel)
  if channel == "INSTANCE_CHAT" then
    return IsInInstanceGroup()
  elseif channel == "RAID" then
    return IsInHomeRaid() or (IsInRaid and IsInRaid() and not IsInInstanceGroup())
  elseif channel == "PARTY" then
    return (IsInHomeParty() and not IsInHomeRaid()) or (IsInGroup and IsInGroup() and not (IsInRaid and IsInRaid()) and not IsInInstanceGroup())
  elseif channel == "GUILD" then
    return (IsInGuild and IsInGuild()) and true or false
  end
  return false
end

function Party:GetAvailableChannels()
  local list = {}
  for i = 1, #self.CHANNEL_ORDER do
    local ch = self.CHANNEL_ORDER[i]
    if self:IsChannelAvailable(ch) then
      table.insert(list, { id = ch, label = self.CHANNEL_LABELS[ch] or ch })
    end
  end
  return list
end

function Party:GetSelectedChannel()
  if self.selectedChannel and self:IsChannelAvailable(self.selectedChannel) then
    return self.selectedChannel
  end
  local avail = self:GetAvailableChannels()
  if #avail > 0 then
    self.selectedChannel = avail[1].id
    return self.selectedChannel
  end
  return nil
end

function Party:CycleChannel()
  local avail = self:GetAvailableChannels()
  if #avail == 0 then
    self.selectedChannel = nil
    return nil
  end
  local cur = self:GetSelectedChannel()
  local nextIdx = 1
  for i = 1, #avail do
    if avail[i].id == cur then
      nextIdx = (i % #avail) + 1
      break
    end
  end
  self.selectedChannel = avail[nextIdx].id
  WTRB:Fire("PARTY_UPDATED")
  return self.selectedChannel
end

function Party:ToggleRounds()
  if self.selectedRounds == 5 then
    self.selectedRounds = 10
  else
    self.selectedRounds = 5
  end
  if self.session and self.session.role == "host" and self.session.phase == "lobby" then
    self.session.rounds = self.selectedRounds
    self:BroadcastOpen()
  end
  WTRB:Fire("PARTY_UPDATED")
  return self.selectedRounds
end

-- Midnight 12.0 Combat/Encounter Addon Comms Guard
function Party:IsCommsRestricted()
  local qc = WTRB.QueueCompanion
  if qc and qc.IsAddonCommsRestricted and qc:IsAddonCommsRestricted() then
    return true
  end
  if IsEncounterInProgress then
    local ok, active = pcall(IsEncounterInProgress)
    if ok and active then return true end
  end
  return false
end

function Party:IsInCombat()
  local qc = WTRB.QueueCompanion
  if qc and qc.inCombat then return true end
  if InCombatLockdown then
    local ok, c = pcall(InCombatLockdown)
    if ok and c then return true end
  end
  return false
end

local function SendAddonRaw(channel, payload)
  if not channel or type(payload) ~= "string" then return false end
  if Party:IsCommsRestricted() then return false end
  if not Party:IsChannelAvailable(channel) then return false end
  if #payload > 250 then
    payload = string.sub(payload, 1, 250)
  end
  if C_ChatInfo and C_ChatInfo.SendAddonMessage then
    local ok, result = pcall(C_ChatInfo.SendAddonMessage, PREFIX, payload, channel)
    if ok and type(result) == "number" and Enum and Enum.SendAddonMessageResult then
      return result == Enum.SendAddonMessageResult.Success
    end
    return ok and result ~= false
  elseif SendAddonMessage then
    local ok, result = pcall(SendAddonMessage, PREFIX, payload, channel)
    return ok and result ~= false
  end
  return false
end

-- ── Public Status Queries ───────────────────────────────────────────────────

function Party:IsInSession()
  return self.session ~= nil
end

function Party:IsInLobby()
  return self.session ~= nil and self.session.phase == "lobby"
end

function Party:IsInMatch()
  return self.session ~= nil and (self.session.phase == "playing" or self.session.phase == "reveal" or self.session.phase == "podium")
end

function Party:IsHost()
  return self.session ~= nil and self.session.role == "host"
end

function Party:GetOpenLobbies()
  local now = GetTime and GetTime() or 0
  local list = {}
  for gid, lob in pairs(self.lobbies) do
    if (now - (lob.lastSeen or 0)) > LOBBY_TTL_SEC then
      self.lobbies[gid] = nil
    elseif not lob.locked and self:IsChannelAvailable(lob.channel) then
      table.insert(list, lob)
    end
  end
  table.sort(list, function(a, b)
    return (a.lastSeen or 0) > (b.lastSeen or 0)
  end)
  return list
end

function Party:GetPlayerCount()
  local s = self.session
  if not s then return 0 end
  if s.role == "host" then
    return #s.playerOrder
  end
  return math.max(s.playerCount or 0, #s.playerOrder)
end

-- ── Discovery Ping ──────────────────────────────────────────────────────────

function Party:PingChannels(force)
  if self:IsCommsRestricted() then return end
  local now = GetTime and GetTime() or 0
  if not force and (now - self.lastPingAt) < 8 then return end
  self.lastPingAt = now
  local avail = self:GetAvailableChannels()
  for i = 1, #avail do
    SendAddonRaw(avail[i].id, "P|PING")
  end
end

-- ── Host Lobby Creation & Roster Management ─────────────────────────────────

local function GenerateGameId()
  local chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  local seed = Engine.HashSeed(MyName() .. ":" .. tostring(time()) .. ":" .. tostring(math.random(1, 999999)))
  local rng = Engine.CreateRng(seed)
  local out = {}
  for i = 1, 4 do
    local idx = math.floor(rng() * #chars) + 1
    out[i] = string.sub(chars, idx, idx)
  end
  return table.concat(out)
end

local function CreatePlayerRecord(name, maxExpRank)
  return {
    name = name,
    maxExpRank = tonumber(maxExpRank) or 12,
    score = 0,
    streak = 0,
    bestStreak = 0,
    correct = 0,
    wrong = 0,
    timeouts = 0,
    correctMsSum = 0,
    correctCount = 0,
    wrongMsSum = 0,
    wrongCount = 0,
    lastDelta = 0,
    lastCorrect = false,
    answeredRound = 0,
  }
end

function Party:HostLobby(channelOverride, variantOverride, diffOverride, roundsOverride)
  if self:IsCommsRestricted() then
    WTRB:Print("Cannot host a Party during an active boss encounter or Mythic+ run. Try again right after combat!")
    return false
  end

  local channel = channelOverride or self:GetSelectedChannel()
  if not channel or not self:IsChannelAvailable(channel) then
    WTRB:Print("Join a Party, Raid, Instance Group, or Guild to host a live in-game party — or try Web Party (/wtrb webparty)!")
    return false
  end

  if self.session then
    self:LeaveOrClose(true)
  end

  local variant = variantOverride or (WTRB.db and WTRB.db.variant) or "raid-boss"
  if not WTRB.Data.Rosters[variant] then variant = "raid-boss" end
  local diff = diffOverride or (WTRB.db and WTRB.db.difficulty) or "medium"
  if not Engine.DIFFICULTIES[diff] then diff = "medium" end
  local rounds = tonumber(roundsOverride) or self.selectedRounds or 5
  if rounds ~= 5 and rounds ~= 10 then rounds = 5 end
  self.selectedRounds = rounds
  self.selectedChannel = channel

  local me = MyName()
  local myMaxExp = WTRB:GetClientMaxExpansionRank()
  local gameId = GenerateGameId()

  local s = {
    gameId = gameId,
    role = "host",
    host = me,
    channel = channel,
    phase = "lobby",
    variant = variant,
    diff = diff,
    rounds = rounds,
    maxExpRank = myMaxExp,
    locked = false,
    players = {},
    playerOrder = {},
    kicked = {},
    playerCount = 1,
    roundIdx = 0,
    totalRounds = rounds,
    hostDeck = nil,
    currentRound = nil,
    roundAnswers = {},
    answeredCount = 0,
    roundStartTime = 0,
    roundTimerSec = 20,
    revealAt = 0,
    nextRoundAt = 0,
    prevLeader = nil,
    leaderName = nil,
    leaderScore = 0,
    leadChanged = false,
    standings = {},
    podium = nil,
    awards = {},
    lastHeartbeatAt = GetTime and GetTime() or 0,
    pausedForEncounter = false,
    pauseStartedAt = 0,
  }

  s.players[me] = CreatePlayerRecord(me, myMaxExp)
  table.insert(s.playerOrder, me)
  self.session = s

  if not self:BroadcastOpen() then
    self.session = nil
    WTRB:Print("Could not announce the lobby. Try again in a moment.")
    WTRB:Fire("PARTY_UPDATED")
    return false
  end
  self:BroadcastRoster()
  WTRB:Print(string.format("Hosted Live Party (%s) in |cFFFFD836%s|r! Waiting for players to join...", gameId, self.CHANNEL_LABELS[channel] or channel))
  WTRB:Fire("PARTY_UPDATED")
  return true
end

function Party:UpdateHostLobbySettings(variant, diff)
  local s = self.session
  if not s or s.role ~= "host" or s.phase ~= "lobby" then return end
  if variant and WTRB.Data.Rosters[variant] then s.variant = variant end
  if diff and Engine.DIFFICULTIES[diff] then s.diff = diff end
  self:BroadcastOpen()
  WTRB:Fire("PARTY_UPDATED")
end

function Party:ToggleLock()
  local s = self.session
  if not s or s.role ~= "host" or s.phase ~= "lobby" then return end
  s.locked = not s.locked
  self:BroadcastOpen()
  self:BroadcastRoster()
  WTRB:Fire("PARTY_UPDATED")
end

function Party:KickPlayer(targetName)
  local s = self.session
  if not s or s.role ~= "host" or s.phase ~= "lobby" or not targetName then return end
  local short = ShortName(targetName)
  if short == s.host then return end
  s.kicked[short] = true
  if s.players[short] then
    s.players[short] = nil
    for i = #s.playerOrder, 1, -1 do
      if s.playerOrder[i] == short then
        table.remove(s.playerOrder, i)
      end
    end
  end
  s.playerCount = #s.playerOrder
  self:RecomputeMaxExpRank()
  SendAddonRaw(s.channel, string.format("P|KICK|%s|%s", s.gameId, SanitizeToken(short)))
  self:BroadcastRoster()
  WTRB:Fire("PARTY_UPDATED")
end

function Party:RecomputeMaxExpRank()
  local s = self.session
  if not s or s.role ~= "host" then return end
  local minRank = WTRB:GetClientMaxExpansionRank()
  for i = 1, #s.playerOrder do
    local rec = s.players[s.playerOrder[i]]
    if rec and rec.maxExpRank and rec.maxExpRank < minRank then
      minRank = rec.maxExpRank
    end
  end
  s.maxExpRank = minRank
end

function Party:BroadcastOpen()
  local s = self.session
  if not s or s.role ~= "host" then return end
  local payload = string.format(
    "P|OPEN|%s|%d|%s|%s|%d|%d|%d",
    s.gameId,
    PROTO_VER,
    SanitizeToken(s.variant),
    SanitizeToken(s.diff),
    s.rounds,
    s.maxExpRank or WTRB:GetClientMaxExpansionRank(),
    s.locked and 1 or 0
  )
  local sent = SendAddonRaw(s.channel, payload)
  s.lastHeartbeatAt = GetTime and GetTime() or 0
  return sent
end

function Party:BroadcastRoster()
  local s = self.session
  if not s or s.role ~= "host" then return end
  s.rosterSeq = (s.rosterSeq or 0) + 1
  local seq = s.rosterSeq
  local gid = s.gameId
  local count = #s.playerOrder
  local lockFlag = s.locked and 1 or 0
  local headerBase = string.format("P|ROSTER|%s|%d|%d|", gid, count, lockFlag)
  local budget = MAX_PAYLOAD - #headerBase - 2 -- room for optional |A chunk flag

  local chunks = {}
  local cur = {}
  local curLen = 0
  for i = 1, count do
    local nm = SanitizeToken(s.playerOrder[i])
    local addLen = (#cur > 0 and 1 or 0) + #nm
    if #cur > 0 and (curLen + addLen) > budget then
      table.insert(chunks, table.concat(cur, ","))
      cur = { nm }
      curLen = #nm
    else
      table.insert(cur, nm)
      curLen = curLen + addLen
    end
  end
  if #cur > 0 then
    table.insert(chunks, table.concat(cur, ","))
  end
  if #chunks == 0 then
    chunks[1] = SanitizeToken(s.host)
  end

  for idx = 1, #chunks do
    local suffix = idx == 1 and "" or "|A"
    local payload = headerBase .. chunks[idx] .. suffix
    if idx == 1 then
      SendAddonRaw(s.channel, payload)
    else
      local ch = s.channel
      DelayCall((idx - 1) * 0.12, function()
        if Party.session and Party.session.gameId == gid and Party.session.phase == "lobby" and Party.session.rosterSeq == seq then
          SendAddonRaw(ch, payload)
        end
      end)
    end
  end
end

-- ── Guest Join & Leave ──────────────────────────────────────────────────────

function Party:JoinLobby(gameId)
  local lob = self.lobbies[gameId]
  local now = GetTime and GetTime() or 0
  if not lob or now - (lob.lastSeen or 0) > LOBBY_TTL_SEC then
    WTRB:Print("That party lobby is no longer open.")
    return false
  end
  if lob.locked then
    WTRB:Print("That party has already locked or started.")
    return false
  end
  if self:IsCommsRestricted() then
    WTRB:Print("Cannot join a Party during an active boss encounter or Mythic+ run.")
    return false
  end
  if not self:IsChannelAvailable(lob.channel) then
    WTRB:Print("You are no longer in the " .. tostring(self.CHANNEL_LABELS[lob.channel] or lob.channel) .. " channel for that lobby.")
    return false
  end

  if self.session then
    self:LeaveOrClose(true)
  end

  local me = MyName()
  local myMaxExp = WTRB:GetClientMaxExpansionRank()

  local names = {}
  if type(lob.names) == "table" then
    for i = 1, #lob.names do names[i] = lob.names[i] end
  else
    names[1] = lob.host
  end
  local hasMe = false
  for i = 1, #names do
    if names[i] == me then hasMe = true break end
  end
  if not hasMe then table.insert(names, me) end

  self.session = {
    gameId = lob.gameId,
    role = "guest",
    host = lob.host,
    channel = lob.channel,
    phase = "lobby",
    variant = lob.variant or "raid-boss",
    diff = lob.diff or "medium",
    rounds = lob.rounds or 5,
    maxExpRank = math.min(lob.maxExpRank or 12, myMaxExp),
    locked = false,
    players = {},
    playerOrder = names,
    playerCount = math.max(lob.playerCount or 1, #names),
    roundIdx = 0,
    totalRounds = lob.rounds or 5,
    currentRound = nil,
    answeredCount = 0,
    roundStartTime = 0,
    roundTimerSec = 20,
    leaderName = nil,
    leaderScore = 0,
    leadChanged = false,
    standings = {},
    podium = nil,
    awards = {},
    myScore = 0,
    myStreak = 0,
    myLastDelta = 0,
    myLastCorrect = false,
    pausedForEncounter = false,
    joinDeadline = now + JOIN_TIMEOUT_SEC,
    lastHostPacketAt = now,
  }

  if WTRB.HidePartyToast then WTRB:HidePartyToast() end
  local payload = string.format("P|JOIN|%s|%s|%d", lob.gameId, SanitizeToken(WTRB.version or "1.1.0"), myMaxExp)
  if not SendAddonRaw(lob.channel, payload) then
    self.session = nil
    WTRB:Print("Could not send the join request. Try again in a moment.")
    WTRB:Fire("PARTY_UPDATED")
    return false
  end
  WTRB:Fire("PARTY_UPDATED")
  return true
end

function Party:LeaveOrClose(silent)
  local s = self.session
  if not s then return end
  if s.role == "host" then
    SendAddonRaw(s.channel, "P|CLOSE|" .. s.gameId)
    self.lobbies[s.gameId] = nil
    if not silent then
      WTRB:Print("Closed your Live Party.")
    end
  else
    SendAddonRaw(s.channel, "P|LEAVE|" .. s.gameId)
    if not silent then
      WTRB:Print("Left " .. tostring(s.host) .. "'s Party.")
    end
  end
  self.session = nil
  WTRB:Fire("PARTY_ENDED")
  WTRB:Fire("PARTY_UPDATED")
end

-- ── Host Match Deck & Round Driver ──────────────────────────────────────────

-- Hidden off-screen PlayerModel probe so Classic / WoW Forever / TBC / MoP hosts
-- never deal a boss/hero model missing from their local client files.
local probeModel = nil
local function ProbeModelAvailable(item)
  if not item then return false end
  if not probeModel and CreateFrame then
    local ok, m = pcall(CreateFrame, "PlayerModel", nil, UIParent)
    if ok and m then
      m:SetSize(4, 4)
      m:SetPoint("TOPLEFT", UIParent, "TOPLEFT", -10000, 10000)
      m:SetAlpha(0)
      if m.EnableMouse then m:EnableMouse(false) end
      m:Show()
      probeModel = m
    end
  end
  if not probeModel or not probeModel.GetModelFileID then
    return true -- Ancient API without GetModelFileID: trust expansion rank filter
  end
  probeModel:ClearModel()
  if item.d and item.d > 0 then
    pcall(probeModel.SetDisplayInfo, probeModel, item.d)
  elseif item.m and item.m > 0 then
    pcall(probeModel.SetModel, probeModel, item.m)
  else
    return false
  end
  local ok, fid = pcall(probeModel.GetModelFileID, probeModel)
  if not ok then return true end
  return (fid ~= nil and fid ~= 0)
end

local function BuildHostRounds(variant, diffId, roundsCount, maxExpRank)
  local raw = WTRB.Data.Rosters[variant] or {}
  local diff = Engine.DIFFICULTIES[diffId] or Engine.DIFFICULTIES.medium
  local shouldProbe = (maxExpRank < 12) and (WTRB:GetClientMaxExpansionRank() < 12)

  local idxById = {}
  local supported = {}
  local tiered = {}
  for i = 1, #raw do
    local item = raw[i]
    idxById[item.id] = i
    if WTRB:GetExpansionRank(item.e) <= maxExpRank then
      table.insert(supported, item)
      if diff.tiers[item.t or 2] then
        table.insert(tiered, item)
      end
    end
  end

  local pool = (#tiered >= 12) and tiered or supported
  if #pool < 4 then
    return nil
  end

  local seed = Engine.HashSeed("wtrb:party:" .. MyName() .. ":" .. tostring(time()) .. ":" .. tostring(math.random(1, 999999)))
  local rng = Engine.CreateRng(seed)

  local deck = {}
  for i = 1, #pool do deck[i] = pool[i] end
  for i = #deck, 2, -1 do
    local j = math.floor(rng() * i) + 1
    deck[i], deck[j] = deck[j], deck[i]
  end

  -- On Classic / WoW Forever / TBC / MoP clients, probe shuffled candidates until we have
  -- `roundsCount` guaranteed-renderable 3D models (avoids blank stages!).
  local verifiedTargets = {}
  for i = 1, #deck do
    if #verifiedTargets >= roundsCount then break end
    local cand = deck[i]
    if (not shouldProbe) or ProbeModelAvailable(cand) then
      table.insert(verifiedTargets, cand)
    end
  end
  if #verifiedTargets == 0 then
    return nil
  end

  local actualRounds = math.min(roundsCount, #verifiedTargets)
  local built = {}
  for r = 1, actualRounds do
    local target = verifiedTargets[r]
    local roundSeed = tostring(seed) .. ":pr" .. tostring(r)
    local choices = Engine.BuildChoices(target, supported, diffId, roundSeed)
    local cIndices = {}
    local targetIdx = idxById[target.id] or 1
    local hasTarget = false
    for ci = 1, math.min(4, #choices) do
      local idx = idxById[choices[ci].id] or 1
      cIndices[ci] = idx
      if idx == targetIdx then hasTarget = true end
    end
    if not hasTarget then
      cIndices[1] = targetIdx
    end
    while #cIndices < 4 do
      table.insert(cIndices, targetIdx)
    end

    local facing = 0.25
    if diff.twistAngle then
      local aRng = Engine.CreateRng(roundSeed .. ":angle")
      facing = (aRng() * 3.8) + 1.1
    end

    table.insert(built, {
      roundIdx = r,
      targetIdx = targetIdx,
      choiceIndices = cIndices,
      timerSec = diff.timerSec or 20,
      facingInt = math.floor(facing * 100 + 0.5),
    })
  end

  return built
end

function Party:HostStartMatch()
  local s = self.session
  if not s or s.role ~= "host" then return false end
  if s.phase ~= "lobby" and s.phase ~= "podium" then return false end
  if self:IsCommsRestricted() then
    WTRB:Print("Wait until the boss encounter / Mythic+ run finishes before starting.")
    return false
  end

  self:RecomputeMaxExpRank()
  local deck = BuildHostRounds(s.variant, s.diff, s.rounds, s.maxExpRank)
  if not deck or #deck == 0 then
    WTRB:Print("Not enough compatible models in this variant for your group's client expansion.")
    return false
  end

  if s.phase == "podium" then self:HostRematch() end
  s.locked = true
  s.phase = "playing"
  s.hostDeck = deck
  s.totalRounds = #deck
  s.roundIdx = 0
  s.prevLeader = nil
  s.leaderName = nil
  s.leaderScore = 0
  s.leadChanged = false
  s.standings = {}
  s.podium = nil
  s.awards = {}
  s.nextRoundAt = 0
  s.revealAt = 0

  -- Reset every player's match stats
  for i = 1, #s.playerOrder do
    local nm = s.playerOrder[i]
    local old = s.players[nm]
    s.players[nm] = CreatePlayerRecord(nm, old and old.maxExpRank or 12)
  end

  self:BroadcastOpen()
  SendAddonRaw(s.channel, string.format("P|START|%s|%d", s.gameId, s.totalRounds))
  WTRB:Fire("PARTY_UPDATED")

  DelayCall(0.35, function()
    if Party.session == s and s.hostDeck == deck and s.phase == "playing" and s.roundIdx == 0 then
      Party:HostLaunchRound(1)
    end
  end)
  return true
end

function Party:HostRematch()
  local s = self.session
  if not s or s.role ~= "host" or s.phase ~= "podium" then return false end
  if self:IsCommsRestricted() then
    WTRB:Print("Wait until after the encounter to rematch.")
    return false
  end
  s.phase = "lobby"
  s.locked = false
  s.podium = nil
  s.awards = {}
  s.currentRound = nil
  s.roundIdx = 0
  s.myScore = 0
  s.myStreak = 0
  s.myLastDelta = 0
  s.myLastCorrect = false
  s.pendingReveal = false
  s.pendingEnd = false
  s.pendingLaunchRound = nil
  s.hostDeck = nil
  s.revealAt = 0
  s.nextRoundAt = 0
  s.leaderName = nil
  s.leaderScore = 0
  s.standings = {}
  s.pausedForEncounter = false
  s.pauseStartedAt = 0
  SendAddonRaw(s.channel, "P|REMATCH|" .. s.gameId)
  self:BroadcastOpen()
  self:BroadcastRoster()
  WTRB:Fire("PARTY_REMATCH")
  WTRB:Fire("PARTY_UPDATED")
  return true
end

function Party:HostLaunchRound(roundIdx)
  local s = self.session
  if not s or s.role ~= "host" or not s.hostDeck then return end
  if self:IsCommsRestricted() then
    if not s.pausedForEncounter then
      s.pausedForEncounter = true
      s.pauseStartedAt = GetTime and GetTime() or 0
    end
    s.pendingLaunchRound = roundIdx
    WTRB:Fire("PARTY_UPDATED")
    return
  end

  local spec = s.hostDeck[roundIdx]
  if not spec then
    self:HostEndMatch()
    return
  end

  s.phase = "playing"
  s.roundIdx = roundIdx
  s.roundAnswers = {}
  s.answeredCount = 0
  s.roundStartTime = GetTime and GetTime() or 0
  s.roundTimerSec = spec.timerSec
  s.revealAt = s.roundStartTime + spec.timerSec + ANSWER_DELIVERY_GRACE_SEC
  s.nextRoundAt = 0
  s.pendingLaunchRound = nil

  local c = spec.choiceIndices
  local payload = string.format(
    "P|RND|%s|%d|%d|%d,%d,%d,%d|%d|%d",
    s.gameId,
    roundIdx,
    spec.targetIdx,
    c[1], c[2], c[3], c[4],
    spec.timerSec,
    spec.facingInt
  )
  SendAddonRaw(s.channel, payload)

  -- Deliver locally to host stage immediately
  self:ApplyIncomingRound(roundIdx, spec.targetIdx, c, spec.timerSec, spec.facingInt)
end

function Party:HostNextStep()
  local s = self.session
  if not s or s.role ~= "host" then return end
  if s.phase == "reveal" then
    s.nextRoundAt = 0
    if s.roundIdx >= s.totalRounds then
      self:HostEndMatch()
    else
      self:HostLaunchRound(s.roundIdx + 1)
    end
  elseif s.phase == "playing" then
    self:HostRevealRound()
  end
end

-- ── Local Round Presentation & Answer Submission ────────────────────────────

function Party:GetRoundTimeLeft()
  local s = self.session
  if not s or not s.currentRound then return 0 end
  local now = s.pausedForEncounter and s.pauseStartedAt or GetTime()
  return math.max(0, s.roundTimerSec - math.max(0, now - s.roundStartTime))
end

function Party:ApplyIncomingRound(roundIdx, targetIdx, choiceIndices, timerSec, facingInt)
  local s = self.session
  if not s then return end
  if s.role == "guest" then
    if (s.phase ~= "playing" and s.phase ~= "reveal") or roundIdx <= s.roundIdx then return end
    if s.joinDeadline then
      if not s.pendingRound or roundIdx > s.pendingRound[1] then
        s.pendingRound = { roundIdx, targetIdx, choiceIndices, timerSec, facingInt }
      end
      return
    end
  end

  local raw = WTRB.Data.Rosters[s.variant] or {}
  local target = raw[targetIdx]
  if not target then return end

  local choices = {}
  local correctSlot = 1
  for i = 1, 4 do
    local item = raw[choiceIndices[i]] or target
    choices[i] = item
    if item.id == target.id then
      correctSlot = i
    end
  end

  local facing = (tonumber(facingInt) or 25) / 100
  local now = GetTime and GetTime() or 0

  s.phase = "playing"
  s.roundIdx = roundIdx
  s.roundTimerSec = tonumber(timerSec) or 20
  s.roundStartTime = now
  s.answeredCount = (s.role == "host") and s.answeredCount or 0
  s.currentRound = {
    roundIdx = roundIdx,
    totalRounds = s.totalRounds or s.rounds or 5,
    target = target,
    targetIdx = targetIdx,
    choices = choices,
    correctSlot = correctSlot,
    timerSec = s.roundTimerSec,
    timeLeft = s.roundTimerSec,
    facing = facing,
    lockedIn = false,
    selectedIndex = nil,
    revealed = false,
    wasCorrect = false,
    pointsEarned = 0,
  }

  WTRB:Fire("PARTY_ROUND", s.currentRound)
  WTRB:Fire("PARTY_UPDATED")
end

function Party:SubmitLocalAnswer(choiceIndex)
  local s = self.session
  if not s or s.phase ~= "playing" or not s.currentRound then return end
  local cur = s.currentRound
  if cur.lockedIn or cur.revealed or s.pausedForEncounter or self:IsCommsRestricted() then return end
  cur.timeLeft = self:GetRoundTimeLeft()
  if cur.timeLeft <= 0 then choiceIndex = nil end

  cur.lockedIn = true
  cur.selectedIndex = choiceIndex -- 1..4 or nil/0 for timeout
  cur.lockedTimeLeft = cur.timeLeft
  local elapsedMs = math.floor(math.max(0, (cur.timerSec - cur.timeLeft) * 1000))
  local wireChoice = (choiceIndex and choiceIndex >= 1 and choiceIndex <= 4) and choiceIndex or 0

  if s.role == "host" then
    self:HostProcessAnswer(MyName(), cur.roundIdx, wireChoice, elapsedMs)
  else
    -- Small random jitter (0.05..0.35s) prevents chat throttle spikes in large 25/40-player raids & guilds!
    local jitter = 0.05 + math.random() * 0.30
    local ch = s.channel
    local payload = string.format("P|ANS|%s|%d|%d|%d", s.gameId, cur.roundIdx, wireChoice, elapsedMs)
    DelayCall(jitter, function()
      if self.session == s and s.currentRound == cur and s.phase == "playing" and not cur.revealed then
        SendAddonRaw(ch, payload)
      end
    end)
  end

  WTRB:Fire("PARTY_UPDATED")
end

-- ── Host Scoring, Reveal & Mario Party Awards ───────────────────────────────

function Party:HostProcessAnswer(senderName, roundIdx, choiceIdx, elapsedMs)
  local s = self.session
  if not s or s.role ~= "host" or s.phase ~= "playing" or not s.currentRound then return end
  if roundIdx ~= s.roundIdx or s.pendingReveal or s.pausedForEncounter or self:IsCommsRestricted() then return end
  if s.revealAt and GetTime() >= s.revealAt then return end

  local short = ShortName(senderName)
  if s.kicked[short] then return end
  local rec = s.players[short]
  if not rec then return end
  if s.roundAnswers[short] then return end -- Already answered this round

  local cur = s.currentRound
  local clampedMs = math.max(50, math.min(cur.timerSec * 1000, tonumber(elapsedMs) or (cur.timerSec * 1000)))
  local timeLeftSec = math.max(0, cur.timerSec - (clampedMs / 1000))
  local isTimeout = (not choiceIdx or choiceIdx == 0)
  local isCorrect = (not isTimeout) and (choiceIdx == cur.correctSlot)

  s.roundAnswers[short] = {
    choiceIdx = choiceIdx or 0,
    elapsedMs = clampedMs,
    isCorrect = isCorrect,
  }
  s.answeredCount = s.answeredCount + 1

  rec.answeredRound = roundIdx
  if isCorrect then
    rec.correct = rec.correct + 1
    rec.streak = rec.streak + 1
    if rec.streak > rec.bestStreak then rec.bestStreak = rec.streak end
    local pts = Engine.ScoreAnswer(true, timeLeftSec, cur.timerSec, rec.streak, s.diff, false, false, true)
    rec.score = rec.score + pts
    rec.lastDelta = pts
    rec.lastCorrect = true
    rec.correctMsSum = rec.correctMsSum + clampedMs
    rec.correctCount = rec.correctCount + 1
  else
    rec.wrong = rec.wrong + 1
    rec.streak = 0
    rec.lastDelta = 0
    rec.lastCorrect = false
    if isTimeout then
      rec.timeouts = rec.timeouts + 1
    else
      rec.wrongMsSum = rec.wrongMsSum + clampedMs
      rec.wrongCount = rec.wrongCount + 1
    end
  end

  WTRB:Fire("PARTY_LOCKIN_COUNT", s.answeredCount, #s.playerOrder)
  WTRB:Fire("PARTY_UPDATED")

  if s.answeredCount >= #s.playerOrder then
    self:HostRevealRound()
  end
end

local function SortPlayerRecords(playersMap, orderList)
  local list = {}
  for i = 1, #orderList do
    local rec = playersMap[orderList[i]]
    if rec then table.insert(list, rec) end
  end
  table.sort(list, function(a, b)
    if (a.score or 0) ~= (b.score or 0) then
      return (a.score or 0) > (b.score or 0)
    end
    if (a.correct or 0) ~= (b.correct or 0) then
      return (a.correct or 0) > (b.correct or 0)
    end
    if (a.bestStreak or 0) ~= (b.bestStreak or 0) then
      return (a.bestStreak or 0) > (b.bestStreak or 0)
    end
    return tostring(a.name) < tostring(b.name)
  end)
  return list
end

function Party:HostRevealRound()
  local s = self.session
  if not s or s.role ~= "host" or s.phase ~= "playing" or not s.currentRound then return end
  if self:IsCommsRestricted() then
    s.pendingReveal = true
    if not s.pausedForEncounter then
      s.pausedForEncounter = true
      s.pauseStartedAt = GetTime and GetTime() or 0
    end
    WTRB:Fire("PARTY_UPDATED")
    return
  end
  s.pendingReveal = false

  -- Mark non-responders as timeouts
  for i = 1, #s.playerOrder do
    local nm = s.playerOrder[i]
    local rec = s.players[nm]
    if rec and rec.answeredRound ~= s.roundIdx then
      rec.answeredRound = s.roundIdx
      rec.wrong = rec.wrong + 1
      rec.timeouts = rec.timeouts + 1
      rec.streak = 0
      rec.lastDelta = 0
      rec.lastCorrect = false
    end
  end

  local sorted = SortPlayerRecords(s.players, s.playerOrder)
  local leader = sorted[1]
  local leaderName = leader and leader.name or s.host
  local leaderScore = leader and leader.score or 0
  local leadChanged = (s.roundIdx > 1) and (s.prevLeader ~= nil) and (s.prevLeader ~= leaderName) and (leaderScore > 0)
  if leaderScore > 0 then
    s.prevLeader = leaderName
  end

  -- Build Top 5 CSV safely under 240 bytes: Name:Score:Delta:Ok
  local header = string.format(
    "P|REV|%s|%d|%s|%d|%d|",
    s.gameId,
    s.roundIdx,
    SanitizeToken(leaderName),
    leaderScore,
    leadChanged and 1 or 0
  )
  local budget = MAX_PAYLOAD - #header - 2 -- Leave room for the optional |A acknowledgement flag.
  local topParts = {}
  local included = {}
  local topLen = 0
  local limit = math.min(5, #sorted)
  for i = 1, limit do
    local r = sorted[i]
    local token = string.format("%s:%d:%d:%d",
      SanitizeToken(r.name),
      r.score or 0,
      r.lastDelta or 0,
      r.lastCorrect and 1 or 0
    )
    local addLen = (#topParts > 0 and 1 or 0) + #token
    if (topLen + addLen) <= budget then
      table.insert(topParts, token)
      included[r.name] = true
      topLen = topLen + addLen
    end
  end

  local topCsv = table.concat(topParts, ",")
  SendAddonRaw(s.channel, header .. topCsv .. "|A")

  -- The public Top 5 can omit a guest's outcome, so send those guests their
  -- actual result in bounded batches. Older clients ignore ACK and the |A flag.
  local ackHeader = string.format("P|ACK|%s|%d|", s.gameId, s.roundIdx)
  local batches, parts, bytes = {}, {}, 0
  for _, rec in ipairs(sorted) do
    if not included[rec.name] and rec.name ~= s.host then
      local token = string.format("%s:%d:%d:%d:%d", SanitizeToken(rec.name), rec.score,
        rec.lastDelta, rec.lastCorrect and 1 or 0, rec.streak)
      if bytes + #token + 1 > MAX_PAYLOAD - #ackHeader then
        batches[#batches + 1] = table.concat(parts, ",")
        parts, bytes = {}, 0
      end
      parts[#parts + 1] = token
      bytes = bytes + #token + 1
    end
  end
  if #parts > 0 then batches[#batches + 1] = table.concat(parts, ",") end
  local cur = s.currentRound
  for i, batch in ipairs(batches) do
    local payload = ackHeader .. batch
    DelayCall(0.12 * i, function()
      if self.session == s and s.currentRound == cur and s.phase == "reveal" then
        SendAddonRaw(s.channel, payload)
      end
    end)
  end

  s.nextRoundAt = (GetTime and GetTime() or 0) + REVEAL_HOLD_SEC
  self:ApplyIncomingReveal(s.roundIdx, leaderName, leaderScore, leadChanged, topCsv)
end

function Party:ApplyIncomingReveal(roundIdx, leaderName, leaderScore, leadChanged, topCsv, expectsAck)
  local s = self.session
  if not s or (s.phase ~= "playing" and s.phase ~= "reveal") or roundIdx < s.roundIdx then return end
  local cur = roundIdx == s.roundIdx and s.currentRound or nil
  if cur and cur.revealed then return end

  s.phase = "reveal"
  s.roundIdx = roundIdx
  s.currentRound = cur
  s.leaderName = leaderName
  s.leaderScore = tonumber(leaderScore) or 0
  s.leadChanged = leadChanged and true or false

  local standings = {}
  local entries = SplitList(",", topCsv)
  local me = MyName()
  local foundSelfInTop = false
  for i = 1, #entries do
    local nm, sc, dl, okFlag = SplitStr(":", entries[i])
    if nm and nm ~= "" then
      local rec = {
        rank = i,
        name = nm,
        score = tonumber(sc) or 0,
        delta = tonumber(dl) or 0,
        lastCorrect = (tonumber(okFlag) == 1),
        isSelf = (nm == me),
      }
      table.insert(standings, rec)
      if rec.isSelf then
        foundSelfInTop = true
        s.myScore = rec.score
        s.myLastDelta = rec.delta
        s.myLastCorrect = rec.lastCorrect
      end
    end
  end
  s.standings = standings

  if not cur then
    WTRB:Fire("PARTY_UPDATED")
    return
  end
  cur.revealed = true
  cur.lockedIn = true
  if s.role == "host" and s.players[me] then
    local myRec = s.players[me]
    cur.wasCorrect = myRec.lastCorrect
    cur.pointsEarned = myRec.lastDelta
    s.myScore = myRec.score
    s.myStreak = myRec.streak
  else
    if foundSelfInTop then
      -- Authoritative host decision (prevents late-packet timed-out guest seeing green +0 PTS)
      cur.wasCorrect = s.myLastCorrect and true or false
      if cur.wasCorrect then
        s.myStreak = (s.myStreak or 0) + 1
        cur.pointsEarned = s.myLastDelta or 0
      else
        s.myStreak = 0
        cur.pointsEarned = 0
      end
    elseif expectsAck then
      cur.awaitingResult = true
      if cur.hostResult then
        self:ApplyPersonalResult(cur.hostResult)
      else
        WTRB:Fire("PARTY_UPDATED")
      end
      return
    else
      -- Old hosts send only their Top 5. Preserve their existing play behavior.
      cur.wasCorrect = (cur.selectedIndex ~= nil and cur.selectedIndex == cur.correctSlot)
      if cur.wasCorrect then
        s.myStreak = (s.myStreak or 0) + 1
        local pts = Engine.ScoreAnswer(true, cur.lockedTimeLeft or 0, cur.timerSec, s.myStreak, s.diff, false, false, true)
        cur.pointsEarned = pts
        s.myScore = (s.myScore or 0) + pts
      else
        s.myStreak = 0
        cur.pointsEarned = 0
      end
    end
  end

  self:PublishPersonalReveal()
end

function Party:ApplyPersonalResult(result)
  local s = self.session
  local cur = s and s.currentRound
  if not cur or not cur.awaitingResult then return end
  cur.awaitingResult = false
  cur.wasCorrect = result.correct
  cur.pointsEarned = result.delta
  s.myScore = result.score
  s.myStreak = result.streak
  s.myLastDelta = result.delta
  s.myLastCorrect = result.correct
  self:PublishPersonalReveal()
end

function Party:ApplyIncomingAck(roundIdx, resultCsv)
  local s = self.session
  local cur = s and s.currentRound
  if not cur or cur.roundIdx ~= roundIdx or cur.hostResult or cur.resultSaved then return end
  local me = MyName()
  for _, entry in ipairs(SplitList(",", resultCsv)) do
    local name, score, delta, correct, streak = SplitStr(":", entry)
    if name == me then
      cur.hostResult = {
        score = tonumber(score) or 0, delta = tonumber(delta) or 0,
        correct = tonumber(correct) == 1, streak = tonumber(streak) or 0,
      }
      if cur.awaitingResult then self:ApplyPersonalResult(cur.hostResult) end
      return
    end
  end
end

function Party:PublishPersonalReveal()
  local s = self.session
  local cur = s and s.currentRound
  if not cur or cur.resultSaved then return end
  cur.resultSaved = true

  if WTRB.db and cur.target then
    WTRB.db.totalAnswered = (WTRB.db.totalAnswered or 0) + 1
    if cur.wasCorrect then
      WTRB.db.totalCorrect = (WTRB.db.totalCorrect or 0) + 1
      if WTRB.db.unlockedBosses then
        WTRB.db.unlockedBosses[cur.target.id] = (WTRB.db.unlockedBosses[cur.target.id] or 0) + 1
      end
    end
    if (s.myStreak or 0) > (WTRB.db.bestStreak or 0) then
      WTRB.db.bestStreak = s.myStreak
    end
  end

  WTRB:Fire("PARTY_REVEAL", {
    roundIdx = cur.roundIdx,
    totalRounds = s.totalRounds or s.rounds or 5,
    currentRound = cur,
    leaderName = s.leaderName,
    leaderScore = s.leaderScore,
    leadChanged = s.leadChanged,
    standings = s.standings,
  })
  WTRB:Fire("PARTY_UPDATED")
end

local function ComputePartyAwards(sorted)
  local awards = {}
  if #sorted == 0 then return awards end

  -- Priority order: SPD, BLD, LRJ, FIR, AFK, SNL so Glory + Leeroy + Standing in Fire
  -- are ALWAYS preserved even when 5-6 awards trigger!

  -- 1. Speed Demon (fastest avg correct speed)
  local fastPlayer, fastMs = nil, nil
  for i = 1, #sorted do
    local r = sorted[i]
    if (r.correctCount or 0) > 0 then
      local avg = r.correctMsSum / r.correctCount
      if not fastMs or avg < fastMs then
        fastMs = avg
        fastPlayer = r
      end
    end
  end
  if fastPlayer and fastMs then
    table.insert(awards, {
      code = "SPD",
      name = fastPlayer.name,
      val = string.format("%.1fs", fastMs / 1000),
    })
  end

  -- 2. Bloodlust Active (highest best streak >= 2)
  local streakPlayer, bestStrk = nil, 1
  for i = 1, #sorted do
    local r = sorted[i]
    if (r.bestStreak or 0) > bestStrk then
      bestStrk = r.bestStreak
      streakPlayer = r
    end
  end
  if streakPlayer then
    table.insert(awards, {
      code = "BLD",
      name = streakPlayer.name,
      val = "x" .. tostring(bestStrk),
    })
  end

  -- 3. Leeroy Jenkins (fastest avg WRONG non-timeout answer!)
  local leeroyPlayer, leeroyMs = nil, nil
  for i = 1, #sorted do
    local r = sorted[i]
    if (r.wrongCount or 0) > 0 then
      local avg = r.wrongMsSum / r.wrongCount
      if not leeroyMs or avg < leeroyMs then
        leeroyMs = avg
        leeroyPlayer = r
      end
    end
  end
  if leeroyPlayer and leeroyMs then
    table.insert(awards, {
      code = "LRJ",
      name = leeroyPlayer.name,
      val = string.format("%.1fs", leeroyMs / 1000),
    })
  end

  -- 4. Standing in Fire (Shame Last Place! Always preserved)
  if #sorted >= 2 then
    local last = sorted[#sorted]
    table.insert(awards, {
      code = "FIR",
      name = last.name,
      val = tostring(last.score or 0) .. "p",
    })
  elseif #sorted == 1 and (sorted[1].score or 0) == 0 then
    table.insert(awards, {
      code = "FIR",
      name = sorted[1].name,
      val = "0p",
    })
  end

  -- 5. AFK at Summoning Stone (most timeouts >= 1)
  local afkPlayer, afkCount = nil, 0
  for i = 1, #sorted do
    local r = sorted[i]
    if (r.timeouts or 0) > afkCount then
      afkCount = r.timeouts
      afkPlayer = r
    end
  end
  if afkPlayer and afkCount >= 1 then
    table.insert(awards, {
      code = "AFK",
      name = afkPlayer.name,
      val = tostring(afkCount) .. "x",
    })
  end

  -- 6. Galaxy Brain Snail (slowest avg correct speed, distinct from Speed Demon)
  local snailPlayer, slowMs = nil, nil
  for i = 1, #sorted do
    local r = sorted[i]
    if (r.correctCount or 0) > 0 and (#sorted == 1 or not fastPlayer or r.name ~= fastPlayer.name) then
      local avg = r.correctMsSum / r.correctCount
      if not slowMs or avg > slowMs then
        slowMs = avg
        snailPlayer = r
      end
    end
  end
  if snailPlayer and slowMs and (not fastPlayer or snailPlayer.name ~= fastPlayer.name) then
    table.insert(awards, {
      code = "SNL",
      name = snailPlayer.name,
      val = string.format("%.1fs", slowMs / 1000),
    })
  end

  return awards
end

function Party:HostEndMatch()
  local s = self.session
  if not s or s.role ~= "host" then return end
  if self:IsCommsRestricted() then
    s.pendingEnd = true
    if not s.pausedForEncounter then
      s.pausedForEncounter = true
      s.pauseStartedAt = GetTime and GetTime() or 0
    end
    WTRB:Fire("PARTY_UPDATED")
    return
  end
  s.pendingEnd = false

  local sorted = SortPlayerRecords(s.players, s.playerOrder)
  local awards = ComputePartyAwards(sorted)

  -- Packet 1: P|END|<gameId>|<podiumCsv> budgeted strictly for ranked podium (<240 bytes)
  local endPrefix = string.format("P|END|%s|", s.gameId)
  local podiumBudget = MAX_PAYLOAD - #endPrefix
  local podiumParts = {}
  local podiumLen = 0
  for i = 1, math.min(10, #sorted) do
    local r = sorted[i]
    local safeName = TruncateUtf8(SanitizeToken(r.name), 24)
    local token = string.format("%s:%d:%d:%d",
      safeName,
      r.score or 0,
      r.correct or 0,
      r.bestStreak or 0
    )
    local addLen = (#podiumParts > 0 and 1 or 0) + #token
    if (podiumLen + addLen) <= podiumBudget then
      table.insert(podiumParts, token)
      podiumLen = podiumLen + addLen
    elseif i <= 3 then
      -- Guarantee Top 3 Gold/Silver/Bronze fit even with ultra-long UTF-8 names
      local tinyName = TruncateUtf8(safeName, 14)
      local tinyTok = string.format("%s:%d:%d:%d", tinyName, r.score or 0, r.correct or 0, r.bestStreak or 0)
      local tinyAdd = (#podiumParts > 0 and 1 or 0) + #tinyTok
      if (podiumLen + tinyAdd) <= podiumBudget then
        table.insert(podiumParts, tinyTok)
        podiumLen = podiumLen + tinyAdd
      end
    end
  end
  local podiumCsv = table.concat(podiumParts, ",")
  SendAddonRaw(s.channel, endPrefix .. podiumCsv)

  -- Packet 2: Dedicated P|AWD|<gameId>|<awardsCsv> budgeted incrementally under 240 bytes!
  local awdPrefix = string.format("P|AWD|%s|", s.gameId)
  local awdBudget = MAX_PAYLOAD - #awdPrefix
  local awardParts = {}
  local awdLen = 0
  for i = 1, math.min(6, #awards) do
    local a = awards[i]
    local safeName = TruncateUtf8(SanitizeToken(a.name), 24)
    local token = string.format("%s:%s:%s", a.code, safeName, SanitizeToken(a.val))
    local addLen = (#awardParts > 0 and 1 or 0) + #token
    if (awdLen + addLen) <= awdBudget then
      table.insert(awardParts, token)
      awdLen = awdLen + addLen
    end
  end
  local awardsCsv = table.concat(awardParts, ",")
  if awardsCsv ~= "" then
    local ch = s.channel
    local gid = s.gameId
    DelayCall(0.12, function()
      if Party.session and Party.session.gameId == gid and Party.session.phase == "podium" then
        SendAddonRaw(ch, awdPrefix .. awardsCsv)
      end
    end)
  end

  -- Also push personal result into GuildComms ladder
  if WTRB.GuildComms and sorted[1] then
    local me = MyName()
    local myRec = s.players[me]
    if myRec then
      local acc = (myRec.correct or 0) / math.max(1, s.totalRounds or 1)
      local rankName = Engine.ComputeRankTier(acc, s.diff)
      WTRB.GuildComms:RecordEntry(me, myRec.score, myRec.bestStreak, s.variant, rankName, true)
    end
  end

  self:ApplyIncomingEnd(podiumCsv, awardsCsv)
end

local function ParseAwardsCsv(awardsCsv)
  local awards = {}
  local aEntries = SplitList(",", awardsCsv)
  for i = 1, #aEntries do
    local code, nm, val = SplitStr(":", aEntries[i])
    if code and nm and nm ~= "" then
      local meta = Party.AWARD_META[code] or {
        code = code,
        title = code,
        tag = "AWARD",
        desc = "",
        isShame = false,
        r = 1, g = 0.85, b = 0.3,
      }
      table.insert(awards, {
        code = code,
        title = meta.title,
        tag = meta.tag,
        desc = meta.desc,
        isShame = meta.isShame,
        r = meta.r, g = meta.g, b = meta.b,
        name = nm,
        val = val or "",
      })
    end
  end
  return awards
end

function Party:FirePodiumEvent()
  local s = self.session
  if not s then return end
  WTRB:Fire("PARTY_PODIUM", {
    channel = s.channel,
    channelLabel = self.CHANNEL_LABELS[s.channel] or s.channel,
    variant = s.variant,
    diff = s.diff,
    totalRounds = s.totalRounds or s.rounds or 5,
    podium = s.podium or {},
    awards = s.awards or {},
    isHost = (s.role == "host"),
  })
  WTRB:Fire("PARTY_UPDATED")
end

function Party:ApplyIncomingEnd(podiumCsv, awardsCsv)
  local s = self.session
  if not s then return end

  s.phase = "podium"
  s.nextRoundAt = 0
  s.revealAt = 0

  local podium = {}
  local pEntries = SplitList(",", podiumCsv)
  local me = MyName()
  for i = 1, #pEntries do
    local nm, sc, cor, strk = SplitStr(":", pEntries[i])
    if nm and nm ~= "" then
      table.insert(podium, {
        rank = i,
        name = nm,
        score = tonumber(sc) or 0,
        correct = tonumber(cor) or 0,
        bestStreak = tonumber(strk) or 0,
        isSelf = (nm == me),
      })
    end
  end

  s.podium = podium
  s.standings = podium
  if awardsCsv and awardsCsv ~= "" then
    s.awards = ParseAwardsCsv(awardsCsv)
  else
    s.awards = s.awards or {}
  end

  self:FirePodiumEvent()
end

function Party:ApplyIncomingAwards(awardsCsv)
  local s = self.session
  if not s then return end
  s.awards = ParseAwardsCsv(awardsCsv)
  if s.phase == "podium" then
    self:FirePodiumEvent()
  end
end

-- ── One-Click Share Party Podium to Chat (Explicit User Click Only!) ────────

function Party:SharePodiumToChat()
  local s = self.session
  if not s or not s.podium or #s.podium == 0 then
    WTRB:Print("Finish a Party match first to share the podium!")
    return
  end
  if self:IsCommsRestricted() then
    WTRB:Print("Chat sharing is paused during boss encounters / Mythic+ runs.")
    return
  end

  local p = s.podium
  local parts = {}
  if p[1] then table.insert(parts, string.format("1st: %s (%s)", p[1].name, FormatNumber(p[1].score))) end
  if p[2] then table.insert(parts, string.format("2nd: %s (%s)", p[2].name, FormatNumber(p[2].score))) end
  if p[3] then table.insert(parts, string.format("3rd: %s (%s)", p[3].name, FormatNumber(p[3].score))) end

  local shameTxt = ""
  if s.awards then
    for i = 1, #s.awards do
      if s.awards[i].code == "FIR" then
        shameTxt = " | {skull} Standing in Fire: " .. s.awards[i].name
        break
      end
    end
  end

  local msg = string.format(
    "{star} [Who's That Raid Boss?! Party] %s%s — Play in-game (/wtrb) or at wowcosmos.com/boss-quiz/party/",
    table.concat(parts, " · "),
    shameTxt
  )
  if #msg > 250 then
    msg = TruncateUtf8(msg, 247) .. "..."
  end

  local ch = s.channel
  if ch and self:IsChannelAvailable(ch) and SendChatMessage then
    pcall(SendChatMessage, msg, ch)
    WTRB:Print("Shared Party Podium to " .. tostring(self.CHANNEL_LABELS[ch] or ch) .. " chat!")
  else
    WTRB:Print(msg)
  end
end

-- ── Incoming Packet Handler ─────────────────────────────────────────────────

local function HandlePacket(message, dist, sender)
  local shortSender = ShortName(sender)
  local me = MyName()
  local p1, p2, p3, p4, p5, p6, p7, p8, p9 = SplitStr("|", message)
  if p1 ~= "P" then return end

  local op = p2

  if op == "PING" then
    if shortSender == me then return end
    local s = Party.session
    if s and s.role == "host" and s.phase == "lobby" and not s.locked and s.channel == dist then
      DelayCall(0.15 + math.random() * 0.25, function()
        if Party.session and Party.session.gameId == s.gameId and Party.session.phase == "lobby" then
          Party:BroadcastOpen()
          Party:BroadcastRoster()
        end
      end)
    end
    return
  end

  local gameId = p3
  if not gameId or gameId == "" then return end
  local active = Party.session
  if active and active.gameId == gameId then
    if active.channel ~= dist then return end
    if active.role == "guest" and active.host == shortSender then
      active.lastHostPacketAt = GetTime and GetTime() or 0
    end
  end

  if op == "OPEN" then
    if shortSender == me then return end
    local protoVer = tonumber(p4) or 1
    local variant = p5 or "raid-boss"
    local diff = p6 or "medium"
    local rounds = tonumber(p7) or 5
    local maxExpRank = tonumber(p8) or 12
    local locked = (tonumber(p9) == 1)

    if protoVer > PROTO_VER then return end

    local existing = Party.lobbies[gameId]
    local lob = existing or {
      gameId = gameId,
      host = shortSender,
      channel = dist,
      names = { shortSender },
      playerCount = 1,
    }
    lob.host = shortSender
    lob.channel = dist
    lob.variant = variant
    lob.diff = diff
    lob.rounds = rounds
    lob.maxExpRank = maxExpRank
    lob.locked = locked
    lob.lastSeen = GetTime and GetTime() or 0
    Party.lobbies[gameId] = lob

    -- Update active guest session metadata if we're in this lobby
    local s = Party.session
    if s and s.gameId == gameId and s.role == "guest" and s.host == shortSender then
      s.variant = variant
      s.diff = diff
      s.rounds = rounds
      s.maxExpRank = math.min(maxExpRank, WTRB:GetClientMaxExpansionRank())
      s.locked = locked
    end

    -- Non-intrusive Party Invite Toast for open lobbies from other players!
    if shortSender ~= me and not locked and not Party.session
      and not Party.toastedGames[gameId] and not Party.dismissedGames[gameId]
      and not Party:IsInCombat() and not Party:IsCommsRestricted() then
      local mainShownOnParty = WTRB.mainFrame and WTRB.mainFrame:IsShown() and WTRB.UI and WTRB.UI.sidebarTab == "party"
      if not mainShownOnParty and WTRB.ShowPartyToast then
        Party.toastedGames[gameId] = true
        WTRB:ShowPartyToast(lob)
      end
    end

    WTRB:Fire("PARTY_UPDATED")
    return
  end

  if op == "JOIN" then
    local s = Party.session
    if not s or s.role ~= "host" or s.gameId ~= gameId then return end
    if s.phase ~= "lobby" or s.locked then return end
    if s.kicked[shortSender] then
      SendAddonRaw(s.channel, string.format("P|KICK|%s|%s", s.gameId, SanitizeToken(shortSender)))
      return
    end
    local guestMaxExp = tonumber(p5) or 12
    if not s.players[shortSender] then
      s.players[shortSender] = CreatePlayerRecord(shortSender, guestMaxExp)
      table.insert(s.playerOrder, shortSender)
      s.playerCount = #s.playerOrder
      Party:RecomputeMaxExpRank()
      Party:BroadcastOpen()
      WTRB:PlaySFX("click")
      WTRB:Fire("PARTY_UPDATED")
    end
    Party:BroadcastRoster()
    return
  end

  if op == "LEAVE" then
    local s = Party.session
    if not s or s.role ~= "host" or s.gameId ~= gameId then return end
    if shortSender == s.host then return end
    if s.players[shortSender] then
      if s.phase == "playing" and s.roundAnswers and s.roundAnswers[shortSender] then
        s.roundAnswers[shortSender] = nil
        s.answeredCount = math.max(0, (s.answeredCount or 0) - 1)
      end
      s.players[shortSender] = nil
      for i = #s.playerOrder, 1, -1 do
        if s.playerOrder[i] == shortSender then
          table.remove(s.playerOrder, i)
        end
      end
      s.playerCount = #s.playerOrder
      Party:RecomputeMaxExpRank()
      Party:BroadcastRoster()
      -- If match is playing and everyone remaining has answered, reveal now!
      if s.phase == "playing" and #s.playerOrder > 0 and s.answeredCount >= #s.playerOrder then
        Party:HostRevealRound()
      end
      WTRB:Fire("PARTY_UPDATED")
    end
    return
  end

  if op == "ROSTER" then
    if shortSender == me then return end
    local count = tonumber(p4) or 1
    local locked = (tonumber(p5) == 1)
    local namesCsv = p6 or ""
    local chunkFlag = p7
    local names = SplitList(",", namesCsv)

    local function AppendUnique(dst, src)
      local seen = {}
      for i = 1, #dst do seen[dst[i]] = true end
      for i = 1, #src do
        local nm = src[i]
        if nm and nm ~= "" and not seen[nm] then
          seen[nm] = true
          table.insert(dst, nm)
        end
      end
    end

    local lob = Party.lobbies[gameId]
    if lob then
      lob.playerCount = count
      lob.locked = locked
      lob.lastSeen = GetTime and GetTime() or 0
      if chunkFlag == "A" and type(lob.names) == "table" then
        AppendUnique(lob.names, names)
      else
        lob.names = names
      end
    end

    local s = Party.session
    if s and s.gameId == gameId and s.role == "guest" and s.host == shortSender then
      s.playerCount = count
      s.locked = locked
      if chunkFlag == "A" and type(s.playerOrder) == "table" then
        AppendUnique(s.playerOrder, names)
      else
        s.playerOrder = names
      end
      if s.joinDeadline then
        for i = 1, #s.playerOrder do
          if s.playerOrder[i] == me then
            s.joinDeadline = nil
            WTRB:Print("Joined " .. tostring(s.host) .. "'s Live Party!")
            local pending = s.pendingRound
            s.pendingRound = nil
            if pending then Party:ApplyIncomingRound(unpack(pending)) end
            break
          end
        end
      end
    end
    WTRB:Fire("PARTY_UPDATED")
    return
  end

  if op == "KICK" then
    if shortSender == me then return end
    local targetName = p4
    local s = Party.session
    if s and s.gameId == gameId and s.role == "guest" and s.host == shortSender and targetName == me then
      Party.session = nil
      WTRB:Print("You were removed from " .. tostring(shortSender) .. "'s Party.")
      WTRB:Fire("PARTY_ENDED")
      WTRB:Fire("PARTY_UPDATED")
    end
    return
  end

  if op == "START" then
    if shortSender == me then return end
    local rounds = tonumber(p4) or 5
    if Party.lobbies[gameId] then
      Party.lobbies[gameId].locked = true
    end
    if WTRB.HidePartyToast and Party.toastedGames[gameId] then
      WTRB:HidePartyToast()
    end
    local s = Party.session
    if s and s.gameId == gameId and s.role == "guest" and s.host == shortSender
      and (s.phase == "lobby" or s.phase == "podium") then
      s.locked = true
      s.phase = "playing"
      s.currentRound = nil
      s.leaderName = nil
      s.leaderScore = 0
      s.totalRounds = rounds
      s.roundIdx = 0
      s.myScore = 0
      s.myStreak = 0
      s.myLastDelta = 0
      s.myLastCorrect = false
      s.podium = nil
      s.awards = {}
      s.standings = {}
      WTRB:PlaySFX("start")
      WTRB:Fire("PARTY_UPDATED")
    end
    return
  end

  if op == "RND" then
    if shortSender == me then return end
    local s = Party.session
    if not s or s.gameId ~= gameId or s.role ~= "guest" or s.host ~= shortSender then return end
    local roundIdx = tonumber(p4) or 1
    local targetIdx = tonumber(p5) or 1
    local cParts = SplitList(",", p6 or "")
    local cIndices = {
      tonumber(cParts[1]) or targetIdx,
      tonumber(cParts[2]) or targetIdx,
      tonumber(cParts[3]) or targetIdx,
      tonumber(cParts[4]) or targetIdx,
    }
    local timerSec = tonumber(p7) or 20
    local facingInt = tonumber(p8) or 25
    Party:ApplyIncomingRound(roundIdx, targetIdx, cIndices, timerSec, facingInt)
    return
  end

  if op == "ANS" then
    local s = Party.session
    if not s or s.gameId ~= gameId or s.role ~= "host" then return end
    if shortSender == me then return end -- Host already processed own answer locally
    local roundIdx = tonumber(p4) or 0
    local choiceIdx = tonumber(p5) or 0
    local elapsedMs = tonumber(p6) or 20000
    Party:HostProcessAnswer(shortSender, roundIdx, choiceIdx, elapsedMs)
    return
  end

  if op == "REV" then
    if shortSender == me then return end
    local s = Party.session
    if not s or s.gameId ~= gameId or s.role ~= "guest" or s.host ~= shortSender then return end
    local roundIdx = tonumber(p4) or 0
    local leaderName = p5 or s.host
    local leaderScore = tonumber(p6) or 0
    local leadChanged = (tonumber(p7) == 1)
    local topCsv = p8 or ""
    Party:ApplyIncomingReveal(roundIdx, leaderName, leaderScore, leadChanged, topCsv, p9 == "A")
    return
  end

  if op == "ACK" then
    local s = Party.session
    if not s or s.gameId ~= gameId or s.role ~= "guest" or s.host ~= shortSender then return end
    Party:ApplyIncomingAck(tonumber(p4), p5 or "")
    return
  end

  if op == "END" then
    if shortSender == me then return end
    local s = Party.session
    if not s or s.gameId ~= gameId or s.role ~= "guest" or s.host ~= shortSender then return end
    local podiumCsv = p4 or ""
    local awardsCsv = p5 or ""
    Party:ApplyIncomingEnd(podiumCsv, awardsCsv)
    return
  end

  if op == "AWD" then
    if shortSender == me then return end
    local s = Party.session
    if not s or s.gameId ~= gameId or s.role ~= "guest" or s.host ~= shortSender then return end
    local awardsCsv = p4 or ""
    Party:ApplyIncomingAwards(awardsCsv)
    return
  end

  if op == "REMATCH" then
    if shortSender == me then return end
    if Party.lobbies[gameId] then
      Party.lobbies[gameId].locked = false
    end
    local s = Party.session
    if s and s.gameId == gameId and s.role == "guest" and s.host == shortSender then
      s.phase = "lobby"
      s.locked = false
      s.podium = nil
      s.awards = {}
      s.currentRound = nil
      s.roundIdx = 0
      s.myScore = 0
      s.myStreak = 0
      s.myLastDelta = 0
      s.myLastCorrect = false
      WTRB:Fire("PARTY_REMATCH")
      WTRB:Fire("PARTY_UPDATED")
    end
    return
  end

  if op == "CLOSE" then
    if shortSender == me then return end
    Party.lobbies[gameId] = nil
    if WTRB.HidePartyToast and Party.toastedGames[gameId] then
      WTRB:HidePartyToast()
    end
    local s = Party.session
    if s and s.gameId == gameId and s.role == "guest" and s.host == shortSender then
      Party.session = nil
      WTRB:Print(tostring(shortSender) .. " closed the Party.")
      WTRB:Fire("PARTY_ENDED")
    end
    WTRB:Fire("PARTY_UPDATED")
    return
  end
end

-- ── Driver Frame (Addon Messages + Host Heartbeat / Timers / Encounter Pause) ─

local driver = CreateFrame("Frame")
driver:RegisterEvent("CHAT_MSG_ADDON")
driver:RegisterEvent("GROUP_ROSTER_UPDATE")
pcall(driver.RegisterEvent, driver, "PARTY_MEMBERS_CHANGED") -- Classic Era fallback

driver:SetScript("OnEvent", function(_, event, prefix, message, dist, sender)
  if event == "CHAT_MSG_ADDON" then
    if prefix ~= PREFIX or type(message) ~= "string" then return end
    if string.sub(message, 1, 2) ~= "P|" then return end
    HandlePacket(message, dist, sender)
  else
    WTRB:Fire("PARTY_UPDATED")
  end
end)

local tickAcc = 0
driver:SetScript("OnUpdate", function(_, elapsed)
  local now = GetTime and GetTime() or 0

  -- Fallback timer queue (for older Classic clients without C_Timer)
  if #pendingTimers > 0 then
    for i = #pendingTimers, 1, -1 do
      if now >= pendingTimers[i].fireAt then
        local fn = pendingTimers[i].fn
        table.remove(pendingTimers, i)
        pcall(fn)
      end
    end
  end

  tickAcc = tickAcc + elapsed
  if tickAcc < 0.2 then return end
  tickAcc = 0

  local s = Party.session
  if not s then return end

  if not Party:IsChannelAvailable(s.channel) then
    Party:LeaveOrClose(true)
    WTRB:Print("Live Party ended because you left its chat channel.")
    return
  end

  -- Pause/resume gracefully across Midnight 12.0 encounter/M+ lockdowns & combat
  local restricted = Party:IsCommsRestricted() or (Party:IsInCombat() and WTRB.db and WTRB.db.pauseInCombat)
  if restricted then
    if not s.pausedForEncounter then
      s.pausedForEncounter = true
      s.pauseStartedAt = now
    end
    return
  elseif s.pausedForEncounter then
    local pausedDur = math.max(0, now - (s.pauseStartedAt or now))
    s.pausedForEncounter = false
    s.pauseStartedAt = 0
    s.roundStartTime = s.roundStartTime + pausedDur
    if s.joinDeadline then s.joinDeadline = s.joinDeadline + pausedDur end
    if s.lastHostPacketAt then s.lastHostPacketAt = math.min(now, s.lastHostPacketAt + pausedDur) end
    if s.revealAt and s.revealAt > 0 then s.revealAt = s.revealAt + pausedDur end
    if s.nextRoundAt and s.nextRoundAt > 0 then s.nextRoundAt = s.nextRoundAt + pausedDur end
    if s.role == "host" then
      if s.pendingEnd then
        s.pendingEnd = false
        Party:HostEndMatch()
      elseif s.pendingReveal then
        s.pendingReveal = false
        Party:HostRevealRound()
      elseif s.pendingLaunchRound then
        local r = s.pendingLaunchRound
        s.pendingLaunchRound = nil
        Party:HostLaunchRound(r)
      end
    end
  end

  if s.role ~= "host" then
    if s.joinDeadline and now >= s.joinDeadline then
      Party:LeaveOrClose(true)
      WTRB:Print("The host did not confirm your join. Refresh the lobby list and try again.")
    elseif s.lastHostPacketAt and now - s.lastHostPacketAt > LOBBY_TTL_SEC then
      Party:LeaveOrClose(true)
      WTRB:Print("Lost contact with the Live Party host.")
    end
    return
  end

  if now - (s.lastHeartbeatAt or 0) >= HEARTBEAT_INTERVAL_SEC then
    Party:BroadcastOpen()
    if s.phase == "lobby" then Party:BroadcastRoster() end
  end
  if s.phase == "playing" and s.revealAt > 0 and now >= s.revealAt then
    Party:HostRevealRound()
  elseif s.phase == "reveal" and s.nextRoundAt > 0 and now >= s.nextRoundAt then
    Party:HostNextStep()
  end
end)

WTRB:On("ENCOUNTER_STATE_CHANGED", function(active)
  if not Party.session then return end
  if active then
    if not Party.session.pausedForEncounter then
      Party.session.pausedForEncounter = true
      Party.session.pauseStartedAt = GetTime and GetTime() or 0
    end
  end
  WTRB:Fire("PARTY_UPDATED")
end)

WTRB:On("PLAYER_READY", function()
  RegisterPrefix()
  DelayCall(3, function()
    Party:PingChannels(true)
  end)
end)
