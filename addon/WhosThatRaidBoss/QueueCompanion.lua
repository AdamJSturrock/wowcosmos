-- Who's That Raid Boss?! — Queue Companion & Combat-Safe Auto-Pause
-- Detects Dungeon Finder (LFD), Raid Finder (LFR), and PvP/Arena queues so you can
-- play while waiting, and auto-pauses/hides the instant a queue pops or combat begins.

local _, NS = ...
local WTRB = NS.Addon
local QC = {}
WTRB.QueueCompanion = QC

QC.inQueue = false
QC.queueLabel = nil
QC.queueStart = 0
QC.inCombat = false
QC.inEncounter = false
QC.inChallengeMode = false
QC.wasPausedByUrgent = false
QC.lfgProposal = false
QC.pvpProposal = false

function QC:IsAddonCommsRestricted()
  if self.inEncounter or self.inChallengeMode then
    return true
  end
  if C_ChatInfo and C_ChatInfo.InChatMessagingLockdown then
    local ok, locked = pcall(C_ChatInfo.InChatMessagingLockdown)
    if ok and locked then return true end
  end
  if IsEncounterInProgress then
    local ok, active = pcall(IsEncounterInProgress)
    if ok and active then return true end
  end
  if C_ChallengeMode and C_ChallengeMode.IsChallengeModeActive then
    local ok, active = pcall(C_ChallengeMode.IsChallengeModeActive)
    if ok and active then return true end
  end
  return false
end

function QC:SyncEncounterFlags()
  if IsEncounterInProgress then
    local ok, active = pcall(IsEncounterInProgress)
    if ok then self.inEncounter = active and true or false end
  end
  if C_ChallengeMode and C_ChallengeMode.IsChallengeModeActive then
    local ok, active = pcall(C_ChallengeMode.IsChallengeModeActive)
    if ok then self.inChallengeMode = active and true or false end
  end
  if InCombatLockdown then
    local ok, combat = pcall(InCombatLockdown)
    if ok then self.inCombat = combat and true or false end
  end
end

local LFG_CATEGORIES = {
  { id = LE_LFG_CATEGORY_LFD or 1,       label = "Dungeon" },
  { id = LE_LFG_CATEGORY_RF or 3,        label = "LFR Raid" },
  { id = LE_LFG_CATEGORY_SCENARIO or 4,  label = "Scenario" },
  { id = LE_LFG_CATEGORY_FLEXRAID or 5,  label = "Raid" },
  { id = LE_LFG_CATEGORY_WORLDPVP or 6,  label = "World PvP" },
}

function QC:CheckQueues()
  local foundLabel = nil

  -- Check Dungeon / LFR / Scenario queues
  if GetLFGMode then
    for i = 1, #LFG_CATEGORIES do
      local cat = LFG_CATEGORIES[i]
      local ok, mode = pcall(GetLFGMode, cat.id)
      if ok and mode == "queued" then
        foundLabel = cat.label
        break
      end
    end
  end

  -- Check Battleground / Arena / Solo Shuffle PvP queues
  if not foundLabel and GetBattlefieldStatus then
    local maxQueues = GetMaxBattlefieldID and GetMaxBattlefieldID() or 3
    for i = 1, maxQueues do
      local ok, status, mapName = pcall(GetBattlefieldStatus, i)
      if ok and status == "queued" then
        foundLabel = (mapName and mapName ~= "" and ("PvP: " .. mapName)) or "PvP Queue"
        break
      end
    end
  end

  local wasQueued = self.inQueue
  local previousLabel = self.queueLabel
  self.inQueue = foundLabel ~= nil
  self.queueLabel = foundLabel

  if self.inQueue and not wasQueued then
    self.queueStart = GetTime()
    self.pendingQueuePrompt = true
    WTRB:Fire("QUEUE_CHANGED", true, foundLabel, 0)
  elseif not self.inQueue and wasQueued then
    self.queueStart = 0
    self.pendingQueuePrompt = false
    if WTRB.HideQueueToast then WTRB:HideQueueToast() end
    WTRB:Fire("QUEUE_CHANGED", false, nil, 0)
  elseif self.inQueue then
    if previousLabel ~= foundLabel and WTRB.UpdateQueueToast then WTRB:UpdateQueueToast(foundLabel) end
    WTRB:Fire("QUEUE_CHANGED", true, self.queueLabel, math.max(0, GetTime() - self.queueStart))
  end
  self:MaybeShowQueuePrompt()
end

function QC:GetWaitSeconds()
  if not self.inQueue or self.queueStart <= 0 then return 0 end
  return math.max(0, math.floor(GetTime() - self.queueStart))
end

function QC:FormatTime(sec)
  sec = math.max(0, math.floor(sec or 0))
  local m = math.floor(sec / 60)
  local s = sec % 60
  return string.format("%02d:%02d", m, s)
end

function QC:HasQueuePop()
  return WTRB.db and WTRB.db.pauseOnQueuePop and (self.lfgProposal or self.pvpProposal)
end

function QC:MaybeShowQueuePrompt()
  if not self.pendingQueuePrompt or not self.inQueue or not WTRB.db then return end
  if self.inCombat or self.inEncounter or self.inChallengeMode or self.lfgProposal or self.pvpProposal then return end

  self.pendingQueuePrompt = false
  local behavior = WTRB.db.queueAutoBehavior or "toast"
  if behavior == "open" then
    if WTRB.ShowMainFrame and not (WTRB.mainFrame and WTRB.mainFrame:IsShown()) then
      WTRB:ShowMainFrame()
    end
  elseif behavior == "toast" then
    if WTRB.ShowQueueToast and not (WTRB.mainFrame and WTRB.mainFrame:IsShown()) then
      WTRB:ShowQueueToast(self.queueLabel)
    end
  end
end

function QC:PauseAndHideForUrgent(reason)
  if WTRB.HideQueueToast then WTRB:HideQueueToast() end
  if WTRB.HidePartyToast then WTRB:HidePartyToast() end
  if WTRB.mainFrame and WTRB.mainFrame:IsShown() then
    self.wasPausedByUrgent = true
    if WTRB.SetPaused then WTRB:SetPaused(true, reason) end
    WTRB.mainFrame:Hide()
  elseif WTRB.Party and WTRB.Party.IsInMatch and WTRB.Party:IsInMatch() then
    self.wasPausedByUrgent = true
    if WTRB.SetPaused then WTRB:SetPaused(true, reason) end
  end
end

function QC:MaybeResumeAfterUrgent()
  if self.wasPausedByUrgent and not self.inCombat and not self.inEncounter
    and not self.inChallengeMode and not self:HasQueuePop() then
    self.wasPausedByUrgent = false
    if WTRB.SetPaused then WTRB:SetPaused(false) end
  end
  self:MaybeShowQueuePrompt()
end

function QC:SyncPvPProposal()
  local wasPending = self.pvpProposal
  self.pvpProposal = false
  if GetBattlefieldStatus then
    local maxQueues = GetMaxBattlefieldID and GetMaxBattlefieldID() or 3
    for i = 1, maxQueues do
      local ok, status = pcall(GetBattlefieldStatus, i)
      if ok and status == "confirm" then
        self.pvpProposal = true
        break
      end
    end
  end
  if self.pvpProposal and not wasPending and self:HasQueuePop() then
    self:PauseAndHideForUrgent("PvP queue popped!")
  end
end

local frame = CreateFrame("Frame")
frame:RegisterEvent("PLAYER_ENTERING_WORLD")
frame:RegisterEvent("PLAYER_REGEN_DISABLED")
frame:RegisterEvent("PLAYER_REGEN_ENABLED")
frame:RegisterEvent("UPDATE_BATTLEFIELD_STATUS")
pcall(frame.RegisterEvent, frame, "ENCOUNTER_START")
pcall(frame.RegisterEvent, frame, "ENCOUNTER_END")
pcall(frame.RegisterEvent, frame, "CHALLENGE_MODE_START")
pcall(frame.RegisterEvent, frame, "CHALLENGE_MODE_COMPLETED")
pcall(frame.RegisterEvent, frame, "CHALLENGE_MODE_RESET")
pcall(frame.RegisterEvent, frame, "LFG_UPDATE")
pcall(frame.RegisterEvent, frame, "LFG_PROPOSAL_SHOW")
pcall(frame.RegisterEvent, frame, "LFG_PROPOSAL_FAILED")
pcall(frame.RegisterEvent, frame, "LFG_PROPOSAL_SUCCEEDED")
pcall(frame.RegisterEvent, frame, "LFG_QUEUE_STATUS_UPDATE")

frame:SetScript("OnEvent", function(_, event)
  if event == "PLAYER_ENTERING_WORLD" then
    QC.lfgProposal = false
    QC:SyncEncounterFlags()
    QC:SyncPvPProposal()
    QC:CheckQueues()
    QC:MaybeResumeAfterUrgent()
  elseif event == "PLAYER_REGEN_DISABLED" then
    QC.inCombat = true
    if WTRB.HidePartyToast then WTRB:HidePartyToast() end
    WTRB:Fire("COMBAT_STATE_CHANGED", true)
    if WTRB.db and WTRB.db.pauseInCombat then
      QC:PauseAndHideForUrgent("Paused for combat")
    end
  elseif event == "PLAYER_REGEN_ENABLED" then
    QC.inCombat = false
    WTRB:Fire("COMBAT_STATE_CHANGED", false)
    QC:MaybeResumeAfterUrgent()
  elseif event == "ENCOUNTER_START" then
    QC.inEncounter = true
    WTRB:Fire("ENCOUNTER_STATE_CHANGED", true, "encounter")
    QC:PauseAndHideForUrgent("Boss encounter")
  elseif event == "ENCOUNTER_END" then
    QC.inEncounter = false
    WTRB:Fire("ENCOUNTER_STATE_CHANGED", false, "encounter")
    QC:MaybeResumeAfterUrgent()
  elseif event == "CHALLENGE_MODE_START" then
    QC.inChallengeMode = true
    WTRB:Fire("ENCOUNTER_STATE_CHANGED", true, "challenge")
    QC:PauseAndHideForUrgent("Mythic+ active")
  elseif event == "CHALLENGE_MODE_COMPLETED" or event == "CHALLENGE_MODE_RESET" then
    QC.inChallengeMode = false
    WTRB:Fire("ENCOUNTER_STATE_CHANGED", false, "challenge")
    QC:MaybeResumeAfterUrgent()
  elseif event == "LFG_PROPOSAL_SHOW" then
    QC.lfgProposal = true
    if QC:HasQueuePop() then QC:PauseAndHideForUrgent("Queue popped!") end
  elseif event == "LFG_PROPOSAL_FAILED" or event == "LFG_PROPOSAL_SUCCEEDED" then
    QC.lfgProposal = false
    QC:CheckQueues()
    QC:MaybeResumeAfterUrgent()
  elseif event == "UPDATE_BATTLEFIELD_STATUS" then
    QC:SyncPvPProposal()
    QC:CheckQueues()
    QC:MaybeResumeAfterUrgent()
  else
    QC:CheckQueues()
  end
end)
