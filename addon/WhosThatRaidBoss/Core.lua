-- Who's That Raid Boss?! — Core Bootstrap, SavedVariables, Sounds, Slash Commands & Copy-Link Dialog
-- Standalone World of Warcraft minigame addon companion to https://wowcosmos.com/boss-quiz/

local ADDON_NAME, NS = ...

local WTRB = {}
_G.WhosThatRaidBoss = WTRB
NS.Addon = WTRB

WTRB.name = ADDON_NAME
WTRB.version = "1.1.0"
WTRB.website = "https://wowcosmos.com/boss-quiz/"
WTRB.partyWebsite = "https://wowcosmos.com/boss-quiz/party/"
WTRB.callbacks = {}
WTRB.Data = {
  Variants = {},
  Rosters = {},
  Rivals = {},
  Stats = {},
}

local DEFAULTS = {
  variant = "raid-boss",
  mode = "daily",
  difficulty = "medium",
  soundEnabled = true,
  queueAutoBehavior = "toast", -- "open" | "toast" | "manual"
  pauseInCombat = true,
  pauseOnQueuePop = true,
  shareGuildScores = true,
  showMinimapButton = true,
  minimapAngle = 195,
  frameScale = 1.0,
  totalAnswered = 0,
  totalCorrect = 0,
  bestStreak = 0,
  currentDailyStreak = 0,
  lastDailyDate = "",
  highScores = {},       -- [variant..":"..mode..":"..difficulty] = { score, accuracy, rank, date }
  dailyCompleted = {},   -- [date..":"..variant..":"..difficulty] = { score, correct, total, rank }
  unlockedBosses = {},   -- [id] = count
  guildLadder = {},      -- [playerName] = { score, streak, variant, rank, ts }
}

function WTRB:Print(msg)
  DEFAULT_CHAT_FRAME:AddMessage("|cFFFFD836[Who's That Raid Boss?!]|r " .. tostring(msg))
end

function WTRB:On(event, fn)
  if not self.callbacks[event] then
    self.callbacks[event] = {}
  end
  table.insert(self.callbacks[event], fn)
end

function WTRB:Fire(event, ...)
  local list = self.callbacks[event]
  if not list then return end
  for i = 1, #list do
    local ok, err = pcall(list[i], ...)
    if not ok then
      self:Print("Internal error (" .. tostring(event) .. "): " .. tostring(err))
    end
  end
end

function WTRB:InitDB()
  if type(WhosThatRaidBossDB) ~= "table" then
    WhosThatRaidBossDB = {}
  end
  for k, v in pairs(DEFAULTS) do
    if WhosThatRaidBossDB[k] == nil then
      if type(v) == "table" then
        WhosThatRaidBossDB[k] = {}
      else
        WhosThatRaidBossDB[k] = v
      end
    end
  end
  self.db = WhosThatRaidBossDB
end

-- Safe Blizzard SOUNDKIT effects (zero extra audio download required)
local SOUND_FALLBACKS = {
  open       = { "IG_QUEST_LIST_OPEN", 875 },
  close      = { "IG_QUEST_LIST_CLOSE", 878 },
  start      = { "UI_PERSONAL_LOOT_BANNER", 41664 },
  tick       = { "UI_BATTLEGROUND_COUNTDOWN_TIMER", 25477 },
  correct    = { "UI_EPICLOOT_TOAST", 31578 },
  streak     = { "UI_LEGENDARY_LOOT_TOAST", 63971 },
  wrong      = { "IG_QUEST_FAILED", 847 },
  lifeline   = { "UI_TRANSMOG_APPLY", 62542 },
  reveal     = { "UI_BONUS_LOOT_ROLL_END", 31581 },
  click      = { "IG_MAINMENU_OPTION_CHECKBOX_ON", 856 },
  victory    = { "UI_GARRISON_MISSION_COMPLETE_ENCOUNTER_CHANCE", 43507 },
}

function WTRB:PlaySFX(key)
  if not self.db or not self.db.soundEnabled then return end
  local spec = SOUND_FALLBACKS[key]
  if not spec then return end
  local kit = (SOUNDKIT and SOUNDKIT[spec[1]]) or spec[2]
  if kit and PlaySound then
    pcall(PlaySound, kit, "SFX")
  end
end

-- Allowed expansions based on WoW client flavor so Classic players never see missing models
local EXPANSION_RANK = {
  classic = 1,
  ["burning-crusade"] = 2,
  wrath = 3,
  cataclysm = 4,
  mists = 5,
  warlords = 6,
  legion = 7,
  ["battle-for-azeroth"] = 8,
  shadowlands = 9,
  dragonflight = 10,
  ["the-war-within"] = 11,
  midnight = 12,
}

function WTRB:GetClientMaxExpansionRank()
  local proj = WOW_PROJECT_ID
  if WOW_PROJECT_CLASSIC and proj == WOW_PROJECT_CLASSIC then return 1 end
  if WOW_PROJECT_BURNING_CRUSADE_CLASSIC and proj == WOW_PROJECT_BURNING_CRUSADE_CLASSIC then return 2 end
  if WOW_PROJECT_WRATH_CLASSIC and proj == WOW_PROJECT_WRATH_CLASSIC then return 3 end
  if WOW_PROJECT_CATACLYSM_CLASSIC and proj == WOW_PROJECT_CATACLYSM_CLASSIC then return 4 end
  if WOW_PROJECT_MISTS_CLASSIC and proj == WOW_PROJECT_MISTS_CLASSIC then return 5 end
  if GetBuildInfo then
    local ok, _, _, _, toc = pcall(GetBuildInfo)
    if ok and type(toc) == "number" and toc > 0 then
      if toc < 20000 then return 1 end
      if toc < 30000 then return 2 end
      if toc < 40000 then return 3 end
      if toc < 50000 then return 4 end
      if toc < 60000 then return 5 end
    end
  end
  return 12
end

function WTRB:GetExpansionRank(expId)
  return EXPANSION_RANK[expId] or 1
end

function WTRB:IsExpansionSupported(expId)
  local rank = self:GetExpansionRank(expId)
  return rank <= self:GetClientMaxExpansionRank()
end

function WTRB:GetPlayerFullName()
  local name = UnitName("player") or "Champion"
  return name
end

-- Copyable URL Popup (WoW's sandbox blocks opening browsers directly from addons)
function WTRB:ShowCopyLinkDialog(url, heading)
  if not self.copyDialog then
    local dlg = CreateFrame("Frame", "WTRBCopyLinkDialog", UIParent)
    dlg:SetSize(480, 152)
    dlg:SetPoint("CENTER")
    dlg:SetFrameStrata("DIALOG")
    dlg:SetMovable(true)
    dlg:EnableMouse(true)
    dlg:RegisterForDrag("LeftButton")
    dlg:SetScript("OnDragStart", dlg.StartMoving)
    dlg:SetScript("OnDragStop", dlg.StopMovingOrSizing)
    tinsert(UISpecialFrames, "WTRBCopyLinkDialog")

    if self.Skin then
      self.Skin.Panel(dlg, true)
    end

    local title = dlg:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
    title:SetPoint("TOPLEFT", 18, -16)
    title:SetPoint("TOPRIGHT", -38, -16)
    title:SetJustifyH("LEFT")
    title:SetTextColor(1, 0.85, 0.28)
    dlg.title = title

    local close = self.Skin and self.Skin.Button(dlg, nil, "ghost") or CreateFrame("Button", nil, dlg, "UIPanelCloseButton")
    close:SetSize(24, 24)
    close:SetPoint("TOPRIGHT", -10, -10)
    if close.SetText then close:SetText("x") end
    close:SetScript("OnClick", function() dlg:Hide() end)

    local note = dlg:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    note:SetPoint("TOPLEFT", 18, -42)
    note:SetPoint("TOPRIGHT", -18, -42)
    note:SetJustifyH("LEFT")
    note:SetTextColor(0.84, 0.78, 0.90)
    note:SetText("Press Ctrl+C (Cmd+C on Mac) to copy, then paste into your browser. WoW's addon sandbox blocks direct external links for security.")

    local box = self.Skin and self.Skin.EditBox(dlg) or CreateFrame("EditBox", nil, dlg, "InputBoxTemplate")
    box:SetSize(444, 28)
    box:SetPoint("TOPLEFT", 18, -82)
    box:SetAutoFocus(true)
    box:SetScript("OnEscapePressed", function() dlg:Hide() end)
    box:SetScript("OnEnterPressed", function() dlg:Hide() end)
    dlg.box = box

    local done = self.Skin and self.Skin.Button(dlg, nil, "primary") or CreateFrame("Button", nil, dlg, "UIPanelButtonTemplate")
    done:SetSize(110, 26)
    done:SetPoint("BOTTOMRIGHT", -18, 14)
    done:SetText("Done")
    done:SetScript("OnClick", function() dlg:Hide() end)

    self.copyDialog = dlg
  end

  local targetUrl = url or self.website
  self.copyDialog.title:SetText(heading or "Open on WoWCosmos.com")
  self.copyDialog:Show()
  self.copyDialog.box:SetText(targetUrl)
  self.copyDialog.box:SetFocus()
  self.copyDialog.box:HighlightText()
  self:PlaySFX("click")
end

-- Addon Compartment hooks (Retail 10.1+ / Midnight 12.x)
function _G.WhosThatRaidBoss_OnAddonCompartmentClick(_, buttonName)
  if buttonName == "RightButton" then
    WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on the Web")
  elseif WTRB.ToggleMainFrame then
    WTRB:ToggleMainFrame()
  end
end

function _G.WhosThatRaidBoss_OnAddonCompartmentEnter(_, menuButtonFrame)
  GameTooltip:SetOwner(menuButtonFrame, "ANCHOR_LEFT")
  GameTooltip:AddLine("|cFFFFD836Who's That Raid Boss?!|r")
  GameTooltip:AddLine("In-Game 3D Silhouette Quiz & Queue Idler", 0.9, 0.85, 0.95)
  GameTooltip:AddLine(" ")
  GameTooltip:AddLine("|cFF39E58CLeft-Click:|r Open Quiz Stage", 1, 1, 1)
  GameTooltip:AddLine("|cFF38D9FFRight-Click:|r Copy wowcosmos.com Link", 1, 1, 1)
  GameTooltip:Show()
end

function _G.WhosThatRaidBoss_OnAddonCompartmentLeave()
  GameTooltip:Hide()
end

-- Minimap Button
function WTRB:CreateMinimapButton()
  if self.minimapButton then return end
  local btn = CreateFrame("Button", "WTRBMinimapButton", Minimap)
  btn:SetSize(32, 32)
  btn:SetFrameStrata("MEDIUM")
  btn:SetFrameLevel(8)
  btn:RegisterForClicks("LeftButtonUp", "RightButtonUp")
  btn:RegisterForDrag("LeftButton")
  btn:SetHighlightTexture("Interface\\Minimap\\UI-Minimap-ZoomButton-Highlight")

  local icon = btn:CreateTexture(nil, "BACKGROUND")
  icon:SetSize(22, 22)
  icon:SetPoint("CENTER")
  icon:SetTexture("Interface\\AddOns\\WhosThatRaidBoss\\Media\\AddonIcon")
  icon:SetTexCoord(0.06, 0.94, 0.06, 0.94)
  btn.icon = icon

  local border = btn:CreateTexture(nil, "OVERLAY")
  border:SetSize(52, 52)
  border:SetPoint("TOPLEFT")
  border:SetTexture("Interface\\Minimap\\MiniMap-TrackingBorder")

  local function UpdatePos()
    local angle = math.rad(self.db.minimapAngle or 195)
    local r = (Minimap:GetWidth() / 2) + 6
    btn:ClearAllPoints()
    btn:SetPoint("CENTER", Minimap, "CENTER", math.cos(angle) * r, math.sin(angle) * r)
  end

  btn:SetScript("OnDragStart", function(selfBtn)
    selfBtn:SetScript("OnUpdate", function()
      local mx, my = Minimap:GetCenter()
      local cx, cy = GetCursorPosition()
      local scale = Minimap:GetEffectiveScale()
      cx, cy = cx / scale, cy / scale
      WTRB.db.minimapAngle = math.deg(math.atan2(cy - my, cx - mx))
      UpdatePos()
    end)
  end)

  btn:SetScript("OnDragStop", function(selfBtn)
    selfBtn:SetScript("OnUpdate", nil)
  end)

  btn:SetScript("OnClick", function(_, button)
    if button == "RightButton" then
      WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on the Web")
    elseif WTRB.ToggleMainFrame then
      WTRB:ToggleMainFrame()
    end
  end)

  btn:SetScript("OnEnter", function(selfBtn)
    GameTooltip:SetOwner(selfBtn, "ANCHOR_LEFT")
    GameTooltip:AddLine("|cFFFFD836Who's That Raid Boss?!|r  |cFF9E94ADv" .. WTRB.version .. "|r")
    GameTooltip:AddLine("3D Silhouette Quiz · Queue Companion", 0.9, 0.86, 0.96)
    if WTRB.db then
      GameTooltip:AddLine(" ")
      GameTooltip:AddDoubleLine("Best Streak:", "|cFFFF9426" .. tostring(WTRB.db.bestStreak or 0) .. "|r", 0.8, 0.76, 0.85, 1, 1, 1)
      GameTooltip:AddDoubleLine("Total Correct:", "|cFF39E58C" .. tostring(WTRB.db.totalCorrect or 0) .. "/" .. tostring(WTRB.db.totalAnswered or 0) .. "|r", 0.8, 0.76, 0.85, 1, 1, 1)
    end
    GameTooltip:AddLine(" ")
    GameTooltip:AddLine("|cFF39E58CLeft-Click:|r Toggle Quiz Stage", 1, 1, 1)
    GameTooltip:AddLine("|cFF38D9FFRight-Click:|r Copy Web Quiz URL", 1, 1, 1)
    GameTooltip:AddLine("|cFFB8ADC6Drag:|r Move around minimap", 0.75, 0.72, 0.82)
    GameTooltip:Show()
  end)

  btn:SetScript("OnLeave", function() GameTooltip:Hide() end)

  UpdatePos()
  btn:SetShown(self.db.showMinimapButton ~= false)
  self.minimapButton = btn
end

-- Slash Commands
function WTRB:RegisterSlashCommands()
  SLASH_WTRB1 = "/wtrb"
  SLASH_WTRB2 = "/raidboss"
  SLASH_WTRB3 = "/bossquiz"
  SlashCmdList["WTRB"] = function(msg)
    local cmd = strtrim((msg or ""):lower())
    if cmd == "" or cmd == "play" or cmd == "open" then
      if WTRB.ToggleMainFrame then WTRB:ToggleMainFrame() end
    elseif cmd == "daily" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart(nil, "daily", nil) end
    elseif cmd == "ranked" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart(nil, "ranked", nil) end
    elseif cmd == "endless" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart(nil, "endless", nil) end
    elseif cmd == "chill" or cmd == "idle" or cmd == "queue" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart(nil, "chill", nil) end
    elseif cmd == "raid" or cmd == "raids" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart("raid-boss", nil, nil) end
    elseif cmd == "world" or cmd == "worldboss" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart("world-boss", nil, nil) end
    elseif cmd == "hero" or cmd == "heroes" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart("hero", nil, nil) end
    elseif cmd == "pet" or cmd == "pets" then
      if WTRB.OpenAndStart then WTRB:OpenAndStart("battle-pet", nil, nil) end
    elseif cmd == "minimap" then
      WTRB.db.showMinimapButton = not WTRB.db.showMinimapButton
      if WTRB.minimapButton then WTRB.minimapButton:SetShown(WTRB.db.showMinimapButton) end
      WTRB:Print("Minimap button " .. (WTRB.db.showMinimapButton and "shown." or "hidden."))
    elseif cmd == "sound" or cmd == "mute" then
      WTRB.db.soundEnabled = not WTRB.db.soundEnabled
      WTRB:Print("Sound effects " .. (WTRB.db.soundEnabled and "enabled." or "muted."))
    elseif cmd == "party" then
      if WTRB.OpenPartyTab then WTRB:OpenPartyTab() end
    elseif cmd == "host" then
      if WTRB.HostPartyNow then WTRB:HostPartyNow() end
    elseif cmd == "webparty" then
      WTRB:ShowCopyLinkDialog(WTRB.partyWebsite, "Play Live Web Party Mode on WoWCosmos")
    elseif cmd == "web" or cmd == "link" or cmd == "url" then
      WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on WoWCosmos")
    else
      WTRB:Print("Commands: |cFFFFD836/wtrb|r (toggle), |cFFFFD836/wtrb party|r, |cFFFFD836/wtrb host|r, |cFFFFD836/wtrb webparty|r, |cFFFFD836/wtrb daily|ranked|endless|chill|r, |cFFFFD836/wtrb raid|world|hero|pet|r, |cFFFFD836/wtrb minimap|r, |cFFFFD836/wtrb sound|r, |cFFFFD836/wtrb web|r")
    end
  end
end

-- Bootstrap Event Frame
local boot = CreateFrame("Frame")
boot:RegisterEvent("ADDON_LOADED")
boot:RegisterEvent("PLAYER_LOGIN")
boot:SetScript("OnEvent", function(_, event, arg1)
  if event == "ADDON_LOADED" and arg1 == ADDON_NAME then
    WTRB:InitDB()
    WTRB:RegisterSlashCommands()
    WTRB:Fire("DB_READY")
  elseif event == "PLAYER_LOGIN" then
    WTRB:CreateMinimapButton()
    WTRB:Fire("PLAYER_READY")
  end
end)
