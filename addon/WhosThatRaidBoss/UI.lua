-- Who's That Raid Boss?! — 10/10 AAA In-Game Stage, Live 3D Silhouette Viewport & Queue Companion UI
local _, NS = ...
local WTRB = NS.Addon
local Skin = WTRB.Skin
local Engine = WTRB.Engine

local UI = {}
WTRB.UI = UI

local LETTERS = { "A", "B", "C", "D" }

-- Size-class camera distance tuning so colossal dragons and tiny pets both frame perfectly
local SIZE_CAM_SCALE = {
  colossal = 1.48,
  large    = 1.28,
  medium   = 1.12,
  small    = 0.96,
}

local function ApplySilhouetteLighting(model)
  -- Triple-layered true silhouette: zero light + tight near/far black fog + full desaturation + particles off!
  if CreateVector3D and CreateColor then
    pcall(model.SetLight, model, true, {
      omnidirectional = false,
      point = CreateVector3D(0, 0, -1),
      ambientIntensity = 0,
      ambientColor = CreateColor(0, 0, 0),
      diffuseIntensity = 0,
      diffuseColor = CreateColor(0, 0, 0),
    })
  else
    pcall(model.SetLight, model, true, false, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0)
  end
  if model.SetFogColor then pcall(model.SetFogColor, model, 0.012, 0.008, 0.024) end
  if model.SetFogNear then pcall(model.SetFogNear, model, 0) end
  if model.SetFogFar then pcall(model.SetFogFar, model, 0.01) end
  if model.SetDesaturation then pcall(model.SetDesaturation, model, 1) end
  if model.SetParticlesEnabled then pcall(model.SetParticlesEnabled, model, false) end
  if model.SetShadowEffect then pcall(model.SetShadowEffect, model, 0) end
end

local function ApplyRevealLighting(model)
  if model.ClearFog then pcall(model.ClearFog, model) end
  if model.SetDesaturation then pcall(model.SetDesaturation, model, 0) end
  if model.SetParticlesEnabled then pcall(model.SetParticlesEnabled, model, true) end
  if CreateVector3D and CreateColor then
    pcall(model.SetLight, model, true, {
      omnidirectional = false,
      point = CreateVector3D(-0.45, -0.75, -0.55),
      ambientIntensity = 0.65,
      ambientColor = CreateColor(0.90, 0.86, 0.98),
      diffuseIntensity = 1.08,
      diffuseColor = CreateColor(1.0, 0.94, 0.82),
    })
  else
    pcall(model.SetLight, model, true, false, -0.45, -0.75, -0.55, 0.65, 0.90, 0.86, 0.98, 1.08, 1.0, 0.94, 0.82)
  end
end

local function ApplyModelCamera(model, item, facing)
  if not item then return end
  if model.SetCamera then pcall(model.SetCamera, model, 0) end
  if model.RefreshCamera then pcall(model.RefreshCamera, model) end
  if model.SetPortraitZoom then pcall(model.SetPortraitZoom, model, 0) end
  if model.SetCamDistanceScale then
    pcall(model.SetCamDistanceScale, model, SIZE_CAM_SCALE[item.sc] or 1.15)
  end
  if model.SetPosition then pcall(model.SetPosition, model, 0, 0, -0.08) end
  if model.SetFacing then pcall(model.SetFacing, model, facing or 0.25) end
end

local function LoadEntryIntoModel(model, item, facing)
  model:ClearModel()
  local loaded = false
  if item.d and item.d > 0 then
    pcall(model.SetDisplayInfo, model, item.d)
    loaded = true
  elseif item.m and item.m > 0 then
    pcall(model.SetModel, model, item.m)
    loaded = true
  end
  ApplyModelCamera(model, item, facing)
  return loaded
end

-- ── Queue Toast Popup ───────────────────────────────────────────────────────
function UI:CreateQueueToast()
  if self.toast then return self.toast end
  local f = CreateFrame("Frame", "WTRBQueueToast", UIParent)
  f:SetSize(356, 98)
  f:SetPoint("TOP", UIParent, "TOP", 0, -110)
  f:SetFrameStrata("DIALOG")
  f:Hide()
  Skin.Panel(f, true)

  local icon = f:CreateTexture(nil, "ARTWORK")
  icon:SetSize(52, 52)
  icon:SetPoint("LEFT", 14, 0)
  icon:SetTexture(Skin.MEDIA .. "AddonIcon")

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  title:SetPoint("TOPLEFT", icon, "TOPRIGHT", 12, 4)
  title:SetPoint("TOPRIGHT", -14, -14)
  title:SetJustifyH("LEFT")
  title:SetTextColor(1, 0.86, 0.30)
  f.title = title

  local sub = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  sub:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -4)
  sub:SetPoint("TOPRIGHT", -14, -36)
  sub:SetJustifyH("LEFT")
  sub:SetTextColor(0.86, 0.81, 0.92)
  sub:SetText("Play Who's That Raid Boss?! while you wait?")
  f.sub = sub

  local playBtn = Skin.Button(f, nil, "primary")
  playBtn:SetSize(116, 26)
  playBtn:SetPoint("BOTTOMLEFT", icon, "BOTTOMRIGHT", 12, -8)
  playBtn:SetText("Play Now")
  playBtn:SetScript("OnClick", function()
    f:Hide()
    WTRB:ShowMainFrame()
  end)

  local laterBtn = Skin.Button(f, nil, "ghost")
  laterBtn:SetSize(84, 26)
  laterBtn:SetPoint("LEFT", playBtn, "RIGHT", 8, 0)
  laterBtn:SetText("Later")
  laterBtn:SetScript("OnClick", function() f:Hide() end)

  self.toast = f
  return f
end

function WTRB:ShowQueueToast(label)
  local toast = UI:CreateQueueToast()
  toast.title:SetText("In " .. tostring(label or "LFG") .. " Queue!")
  toast:Show()
  WTRB:PlaySFX("open")
end

function WTRB:HideQueueToast()
  if UI.toast then UI.toast:Hide() end
end

-- ── Main AAA Stage Window ───────────────────────────────────────────────────
function UI:CreateMainFrame()
  if self.frame then return self.frame end

  local f = CreateFrame("Frame", "WhosThatRaidBossFrame", UIParent)
  f:SetSize(948, 656)
  f:SetPoint("CENTER")
  f:SetFrameStrata("HIGH")
  f:SetMovable(true)
  f:EnableMouse(true)
  f:SetClampedToScreen(true)
  f:RegisterForDrag("LeftButton")
  f:SetScript("OnDragStart", f.StartMoving)
  f:SetScript("OnDragStop", f.StopMovingOrSizing)
  f:Hide()
  tinsert(UISpecialFrames, "WhosThatRaidBossFrame")

  Skin.MainFrame(f)
  WTRB.mainFrame = f
  self.frame = f
  self.paused = false
  self.pauseReason = nil
  self.flashAlpha = 0
  self.revealSpin = false
  self.draggingModel = false
  self.lastCursorX = 0
  self.lastTickSecond = -1
  self.sidebarTab = "ladder"

  -- ── Top Crest Header ──────────────────────────────────────────────────────
  -- Top-Left Queue Status Pill
  local queuePill = CreateFrame("Frame", nil, f)
  queuePill:SetSize(218, 28)
  queuePill:SetPoint("TOPLEFT", 32, -24)
  Skin.Panel(queuePill, true)
  local qDot = queuePill:CreateTexture(nil, "OVERLAY")
  qDot:SetSize(10, 10)
  qDot:SetPoint("LEFT", 10, 0)
  qDot:SetColorTexture(0.45, 0.42, 0.54, 1)
  local qText = queuePill:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  qText:SetPoint("LEFT", qDot, "RIGHT", 7, 0)
  qText:SetPoint("RIGHT", -8, 0)
  qText:SetJustifyH("LEFT")
  qText:SetWordWrap(false)
  qText:SetText("QUEUE READY · IDLE")
  self.queueDot = qDot
  self.queueText = qText

  -- Center Variant Mashup Logo Crest (preserves exact 1.53:1 Pokémon x WoW logo proportions, 10px clearance above tabs!)
  local logoTex = f:CreateTexture(nil, "OVERLAY", nil, 6)
  logoTex:SetSize(218, 142)
  logoTex:SetPoint("TOP", f, "TOP", -14, 54)
  logoTex:SetTexture(Skin.MEDIA .. "LogoRaidBoss")
  logoTex:SetTexCoord(0, 1, 0.16, 0.84)
  self.logoTex = logoTex

  -- Bottom Footer Info Pill + WoWCosmos official brand badge
  local footerPill = CreateFrame("Frame", nil, f)
  footerPill:SetSize(530, 22)
  footerPill:SetPoint("BOTTOMLEFT", f, "BOTTOMLEFT", 96, 20)
  Skin.Panel(footerPill, false)
  local footerFs = footerPill:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  footerFs:SetPoint("CENTER", 0, 0)
  footerFs:SetTextColor(0.82, 0.77, 0.89)
  footerFs:SetText(string.format("%d+ Native In-Game 3D Models · Retail & Classic · /wtrb", (WTRB.Data.Stats and WTRB.Data.Stats.total) or 3550))

  local brandTex = f:CreateTexture(nil, "OVERLAY", nil, 5)
  brandTex:SetSize(86, 28)
  brandTex:SetPoint("BOTTOMRIGHT", f, "BOTTOMRIGHT", -68, 17)
  brandTex:SetTexture(Skin.MEDIA .. "BrandMasthead")
  brandTex:SetAlpha(0.90)
  self.brandTex = brandTex

  -- Top-Right Controls: Streak Pill + SFX + Web + Close
  local closeBtn = Skin.Button(f, nil, "crimson")
  closeBtn:SetSize(26, 26)
  closeBtn:SetPoint("TOPRIGHT", -28, -24)
  closeBtn:SetText("X")
  closeBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("close")
    f:Hide()
  end)

  local webBtn = Skin.Button(f, nil, "ghost")
  webBtn:SetSize(56, 26)
  webBtn:SetPoint("RIGHT", closeBtn, "LEFT", -6, 0)
  webBtn:SetText("Web")
  webBtn:SetScript("OnClick", function()
    WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on WoWCosmos.com")
  end)

  local sfxBtn = Skin.Button(f, nil, "ghost")
  sfxBtn:SetSize(46, 26)
  sfxBtn:SetPoint("RIGHT", webBtn, "LEFT", -6, 0)
  sfxBtn:SetScript("OnClick", function()
    WTRB.db.soundEnabled = not WTRB.db.soundEnabled
    UI:UpdateTopBar()
    if WTRB.db.soundEnabled then WTRB:PlaySFX("click") end
  end)
  self.sfxBtn = sfxBtn

  local streakPill = CreateFrame("Frame", nil, f)
  streakPill:SetSize(124, 28)
  streakPill:SetPoint("RIGHT", sfxBtn, "LEFT", -8, 0)
  Skin.Panel(streakPill, true)
  local streakFs = streakPill:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  streakFs:SetPoint("CENTER", 0, 0)
  streakFs:SetText("STREAK  x0")
  streakFs:SetTextColor(1, 0.78, 0.28)
  self.streakPill = streakPill
  self.streakFs = streakFs

  -- ── Variant Tabs Row (Left 610px) ─────────────────────────────────────────
  self.variantBtns = {}
  local variantLabels = {
    ["raid-boss"]  = "Raid Boss",
    ["world-boss"] = "World Boss",
    ["hero"]       = "Hero",
    ["battle-pet"] = "Battle Pet",
  }
  for idx, vid in ipairs(Engine.VARIANT_ORDER) do
    local b = Skin.Button(f, nil, "tab")
    b:SetSize(148, 28)
    b:SetPoint("TOPLEFT", 32 + (idx - 1) * 154, -98)
    b:SetText(variantLabels[vid])
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      WTRB.db.variant = vid
      UI:StartNewMatch()
    end)
    self.variantBtns[vid] = b
  end

  -- ── Mode & Difficulty Controls Bar ────────────────────────────────────────
  self.modeBtns = {}
  for idx, mid in ipairs(Engine.MODE_ORDER) do
    local b = Skin.Button(f, nil, "ghost")
    b:SetSize(74, 22)
    b:SetPoint("TOPLEFT", 32 + (idx - 1) * 78, -132)
    b:SetText(Engine.MODES[mid].label)
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      WTRB.db.mode = mid
      UI:StartNewMatch()
    end)
    self.modeBtns[mid] = b
  end

  self.diffBtns = {}
  for idx, did in ipairs(Engine.DIFFICULTY_ORDER) do
    local b = Skin.Button(f, nil, "ghost")
    b:SetSize(64, 22)
    b:SetPoint("TOPLEFT", 376 + (idx - 1) * 68, -132)
    b:SetText(Engine.DIFFICULTIES[did].label)
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      WTRB.db.difficulty = did
      UI:StartNewMatch()
    end)
    self.diffBtns[did] = b
  end

  -- ── Main Spotlight Stage (610 x 324) ──────────────────────────────────────
  local stage = CreateFrame("Frame", nil, f)
  stage:SetSize(610, 324)
  stage:SetPoint("TOPLEFT", 32, -162)
  Skin.Panel(stage, true)
  self.stage = stage

  local sunburst = stage:CreateTexture(nil, "BACKGROUND", nil, -4)
  sunburst:SetPoint("TOPLEFT", 2, -2)
  sunburst:SetPoint("BOTTOMRIGHT", -2, 2)
  sunburst:SetTexture(Skin.MEDIA .. "StageSunburst")
  self.sunburst = sunburst

  -- Dark radial vignette edges
  local shadeBot = stage:CreateTexture(nil, "BACKGROUND", nil, -2)
  shadeBot:SetPoint("BOTTOMLEFT", 2, 2)
  shadeBot:SetPoint("BOTTOMRIGHT", -2, 2)
  shadeBot:SetHeight(72)
  shadeBot:SetColorTexture(0.04, 0.025, 0.065, 0.78)
  if shadeBot.SetGradient and CreateColor then
    shadeBot:SetColorTexture(1, 1, 1, 1)
    shadeBot:SetGradient("VERTICAL", CreateColor(0.03, 0.02, 0.05, 0.94), CreateColor(0.03, 0.02, 0.05, 0.0))
  end

  -- Live 3D PlayerModel Viewport!
  local model = CreateFrame("PlayerModel", nil, stage)
  model:SetPoint("TOPLEFT", 18, -28)
  model:SetPoint("BOTTOMRIGHT", -18, 44)
  model:EnableMouse(true)
  model:EnableMouseWheel(true)
  model:SetScript("OnModelLoaded", function(selfModel)
    UI:SyncModelAppearance(selfModel)
  end)
  model:SetScript("OnMouseDown", function(_, button)
    if button == "LeftButton" and UI.match and UI.match.current and UI.match.current.answered then
      UI.draggingModel = true
      UI.revealSpin = false
      UI.lastCursorX = GetCursorPosition()
    end
  end)
  model:SetScript("OnMouseUp", function()
    UI.draggingModel = false
  end)
  model:SetScript("OnMouseWheel", function(selfModel, delta)
    if UI.match and UI.match.current and UI.match.current.answered and selfModel.GetCamDistanceScale then
      local curScale = selfModel:GetCamDistanceScale() or 1.15
      local nextScale = math.max(0.65, math.min(2.2, curScale - delta * 0.10))
      pcall(selfModel.SetCamDistanceScale, selfModel, nextScale)
    end
  end)
  self.model = model

  -- White/gold Reveal Flash Overlay (dedicated frame ABOVE 3D PlayerModel so flash covers the boss!)
  local flashFrame = CreateFrame("Frame", nil, stage)
  flashFrame:SetPoint("TOPLEFT", 2, -2)
  flashFrame:SetPoint("BOTTOMRIGHT", -2, 2)
  flashFrame:SetFrameLevel(model:GetFrameLevel() + 8)
  local flash = flashFrame:CreateTexture(nil, "OVERLAY", nil, 6)
  flash:SetAllPoints()
  flash:SetColorTexture(1, 0.94, 0.72, 0)
  flash:Hide()
  self.flashTex = flash

  local hudLevel = model:GetFrameLevel() + 5

  -- Top-Left Stage HUD: Round + Score + Lives
  local hudLeft = CreateFrame("Frame", nil, stage)
  hudLeft:SetSize(260, 26)
  hudLeft:SetPoint("TOPLEFT", 10, -10)
  hudLeft:SetFrameLevel(hudLevel)
  Skin.Fill(hudLeft, "BACKGROUND", -1, 0.05, 0.035, 0.08, 0.88)
  local roundFs = hudLeft:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  roundFs:SetPoint("LEFT", 10, 0)
  roundFs:SetTextColor(1, 0.88, 0.40)
  self.roundFs = roundFs

  local scoreFs = hudLeft:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  scoreFs:SetPoint("RIGHT", -10, 0)
  scoreFs:SetTextColor(0.32, 0.95, 0.62)
  self.scoreFs = scoreFs

  -- Top-Right Stage HUD: Live 3D Status / Era & Lore Hint Badge
  local hintPill = CreateFrame("Frame", nil, stage)
  hintPill:SetSize(258, 26)
  hintPill:SetPoint("TOPRIGHT", -10, -10)
  hintPill:SetFrameLevel(hudLevel)
  Skin.Fill(hintPill, "BACKGROUND", -1, 0.06, 0.04, 0.11, 0.90)
  local hintFs = hintPill:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  hintFs:SetPoint("LEFT", 8, 0)
  hintFs:SetPoint("RIGHT", -8, 0)
  hintFs:SetJustifyH("CENTER")
  hintFs:SetWordWrap(false)
  hintFs:SetTextColor(0.66, 0.94, 1.0)
  hintFs:SetText("LIVE IN-GAME 3D SILHOUETTE")
  self.hintPill = hintPill
  self.hintFs = hintFs

  -- Glowing Countdown Energy Bar (Bottom of Stage)
  local timerWrap = CreateFrame("Frame", nil, stage)
  timerWrap:SetSize(392, 22)
  timerWrap:SetPoint("BOTTOM", stage, "BOTTOM", 0, 12)
  timerWrap:SetFrameLevel(hudLevel)
  Skin.Panel(timerWrap, true)
  local timerFill = timerWrap:CreateTexture(nil, "ARTWORK")
  timerFill:SetPoint("TOPLEFT", 2, -2)
  timerFill:SetPoint("BOTTOMLEFT", 2, 2)
  timerFill:SetWidth(388)
  timerFill:SetColorTexture(0.98, 0.76, 0.22, 0.95)
  local timerFs = timerWrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  timerFs:SetPoint("CENTER", 0, 0)
  timerFs:SetShadowColor(0, 0, 0, 1)
  timerFs:SetShadowOffset(1, -1)
  self.timerWrap = timerWrap
  self.timerFill = timerFill
  self.timerFs = timerFs

  -- Post-Reveal Ribbon (Replaces Timer Bar after answering)
  local revealBar = CreateFrame("Frame", nil, stage)
  revealBar:SetSize(586, 56)
  revealBar:SetPoint("BOTTOM", stage, "BOTTOM", 0, 8)
  revealBar:SetFrameLevel(hudLevel + 1)
  Skin.Panel(revealBar, true)
  revealBar:Hide()
  self.revealBar = revealBar

  local revealTitle = revealBar:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  revealTitle:SetPoint("TOPLEFT", 12, -8)
  revealTitle:SetPoint("TOPRIGHT", -228, -8)
  revealTitle:SetJustifyH("LEFT")
  revealTitle:SetWordWrap(false)
  self.revealTitle = revealTitle

  local revealSub = revealBar:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  revealSub:SetPoint("BOTTOMLEFT", 12, 9)
  revealSub:SetPoint("BOTTOMRIGHT", -228, 9)
  revealSub:SetJustifyH("LEFT")
  revealSub:SetWordWrap(false)
  revealSub:SetTextColor(0.84, 0.79, 0.90)
  self.revealSub = revealSub

  local nextBtn = Skin.Button(revealBar, nil, "primary")
  nextBtn:SetSize(116, 34)
  nextBtn:SetPoint("RIGHT", -10, 0)
  nextBtn:SetText("Next Boss ->")
  nextBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    UI:AdvanceRound()
  end)
  self.nextBtn = nextBtn

  local dossierBtn = Skin.Button(revealBar, nil, "ghost")
  dossierBtn:SetSize(92, 34)
  dossierBtn:SetPoint("RIGHT", nextBtn, "LEFT", -8, 0)
  dossierBtn:SetText("3D Web Link")
  dossierBtn:SetScript("OnClick", function()
    local cur = UI.match and UI.match.current
    if cur and cur.target then
      local url = "https://wowcosmos.com/models/" .. tostring(cur.target.s or "") .. "/"
      WTRB:ShowCopyLinkDialog(url, "Inspect " .. cur.target.n .. " in 3D on WoWCosmos")
    end
  end)
  self.dossierBtn = dossierBtn

  -- Match Summary Overlay (Covers Stage & 3D Model cleanly on Match End)
  local summary = CreateFrame("Frame", nil, stage)
  summary:SetPoint("TOPLEFT", 6, -6)
  summary:SetPoint("BOTTOMRIGHT", -6, 6)
  summary:SetFrameLevel(model:GetFrameLevel() + 14)
  Skin.Panel(summary, true)
  summary:Hide()
  self.summary = summary

  local sumKicker = summary:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  sumKicker:SetPoint("TOP", 0, -24)
  sumKicker:SetTextColor(0.88, 0.80, 0.96)
  self.sumKicker = sumKicker

  local sumRank = summary:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
  sumRank:SetPoint("TOP", sumKicker, "BOTTOM", 0, -8)
  Skin.Heading(sumRank, 28)
  self.sumRank = sumRank

  local sumScore = summary:CreateFontString(nil, "OVERLAY", "GameFontHighlightLarge")
  sumScore:SetPoint("TOP", sumRank, "BOTTOM", 0, -14)
  sumScore:SetTextColor(1, 0.92, 0.56)
  self.sumScore = sumScore

  local sumStats = summary:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  sumStats:SetPoint("TOP", sumScore, "BOTTOM", 0, -10)
  sumStats:SetTextColor(0.88, 0.84, 0.95)
  self.sumStats = sumStats

  local sumRival = summary:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  sumRival:SetPoint("TOP", sumStats, "BOTTOM", 0, -14)
  sumRival:SetTextColor(0.35, 0.90, 1.0)
  self.sumRival = sumRival

  local playAgainBtn = Skin.Button(summary, nil, "primary")
  playAgainBtn:SetSize(148, 34)
  playAgainBtn:SetPoint("BOTTOM", -166, 26)
  playAgainBtn:SetText("Play Again")
  playAgainBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("start")
    UI:StartNewMatch()
  end)

  local shareChatBtn = Skin.Button(summary, nil, "emerald")
  shareChatBtn:SetSize(156, 34)
  shareChatBtn:SetPoint("BOTTOM", 0, 26)
  shareChatBtn:SetText("Share to Chat")
  shareChatBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.GuildComms then WTRB.GuildComms:ShareMatchToChat(UI.match) end
  end)

  local webChallengeBtn = Skin.Button(summary, nil, "ghost")
  webChallengeBtn:SetSize(148, 34)
  webChallengeBtn:SetPoint("BOTTOM", 166, 26)
  webChallengeBtn:SetText("Copy Web Link")
  webChallengeBtn:SetScript("OnClick", function()
    WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on WoWCosmos.com")
  end)

  -- ── Answer Deck & Lifelines (Bottom Left) ─────────────────────────────────
  local deckY = -498

  local fiftyBtn = Skin.LifelineButton(f, "50/50", "Cut 2")
  fiftyBtn:SetPoint("TOPLEFT", 32, deckY)
  fiftyBtn:SetScript("OnClick", function()
    if UI.match and Engine.ApplyFiftyFifty(UI.match) then
      WTRB:PlaySFX("lifeline")
      UI:RefreshPlaquesAndLifelines()
    end
  end)
  self.fiftyBtn = fiftyBtn

  self.plaques = {}
  local plaqueW, plaqueH = 216, 44
  for i = 1, 4 do
    local col = (i - 1) % 2
    local row = math.floor((i - 1) / 2)
    local p = Skin.AnswerPlaque(f, LETTERS[i])
    p:SetSize(plaqueW, plaqueH)
    p:SetPoint("TOPLEFT", 116 + col * (plaqueW + 10), deckY - row * (plaqueH + 8))
    p:SetScript("OnClick", function()
      UI:OnPickAnswer(i)
    end)
    self.plaques[i] = p
  end

  local hintBtn = Skin.LifelineButton(f, "HINT", "Lore Clue")
  hintBtn:SetPoint("TOPLEFT", 568, deckY)
  hintBtn:SetScript("OnClick", function()
    if UI.match and Engine.ApplyHint(UI.match) then
      WTRB:PlaySFX("lifeline")
      UI:RefreshHintPill()
      UI:RefreshPlaquesAndLifelines()
    end
  end)
  self.hintBtn = hintBtn

  -- ── Right Sidebar (Guild Queue Ladder + Live 3D Lore Rival) ───────────────
  local sideX = 656
  local sideW = 260

  -- Top Sidebar Card: Guild Queue Ladder / My Stats / Options
  local ladderCard = CreateFrame("Frame", nil, f)
  ladderCard:SetSize(sideW, 258)
  ladderCard:SetPoint("TOPLEFT", sideX, -98)
  Skin.Panel(ladderCard, true)
  self.ladderCard = ladderCard

  local sideTabs = {
    { id = "ladder",  label = "Guild Ladder" },
    { id = "stats",   label = "My Stats" },
    { id = "options", label = "Options" },
  }
  self.sideTabBtns = {}
  for idx, tinfo in ipairs(sideTabs) do
    local tb = Skin.Button(ladderCard, nil, "tab")
    tb:SetSize(80, 24)
    tb:SetPoint("TOPLEFT", 8 + (idx - 1) * 82, -8)
    tb:SetText(tinfo.label)
    tb:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      UI.sidebarTab = tinfo.id
      UI:RefreshSidebar()
    end)
    self.sideTabBtns[tinfo.id] = tb
  end

  -- Ladder Pane
  local ladderPane = CreateFrame("Frame", nil, ladderCard)
  ladderPane:SetPoint("TOPLEFT", 8, -38)
  ladderPane:SetPoint("BOTTOMRIGHT", -8, 8)
  self.ladderPane = ladderPane

  local hRank = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hRank:SetPoint("TOPLEFT", 8, -2)
  hRank:SetText("#")
  local hName = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hName:SetPoint("TOPLEFT", 26, -2)
  hName:SetText("PLAYER")
  local hScore = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hScore:SetPoint("TOPRIGHT", -48, -2)
  hScore:SetText("SCORE")
  local hStrk = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hStrk:SetPoint("TOPRIGHT", -8, -2)
  hStrk:SetText("STRK")

  self.ladderRows = {}
  for i = 1, 6 do
    local row = CreateFrame("Frame", nil, ladderPane)
    row:SetSize(240, 24)
    row:SetPoint("TOPLEFT", 2, -20 - (i - 1) * 26)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.09, 0.065, 0.14, 0.85)
    row.rankFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.rankFs:SetPoint("LEFT", 6, 0)
    row.rankFs:SetWidth(18)
    row.rankFs:SetJustifyH("LEFT")

    row.nameFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.nameFs:SetPoint("LEFT", 24, 0)
    row.nameFs:SetWidth(114)
    row.nameFs:SetJustifyH("LEFT")
    row.nameFs:SetWordWrap(false)

    row.scoreFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.scoreFs:SetPoint("RIGHT", -46, 0)
    row.scoreFs:SetWidth(54)
    row.scoreFs:SetJustifyH("RIGHT")

    row.streakFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.streakFs:SetPoint("RIGHT", -6, 0)
    row.streakFs:SetWidth(34)
    row.streakFs:SetJustifyH("RIGHT")
    row.streakFs:SetTextColor(1, 0.62, 0.20)

    self.ladderRows[i] = row
  end

  local shareBtn = Skin.Button(ladderPane, nil, "ghost")
  shareBtn:SetSize(236, 24)
  shareBtn:SetPoint("BOTTOM", 0, 2)
  shareBtn:SetText("Share Current Score to Chat")
  shareBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.GuildComms then WTRB.GuildComms:ShareMatchToChat(UI.match) end
  end)

  -- Stats Pane
  local statsPane = CreateFrame("Frame", nil, ladderCard)
  statsPane:SetPoint("TOPLEFT", 10, -40)
  statsPane:SetPoint("BOTTOMRIGHT", -10, 10)
  statsPane:Hide()
  self.statsPane = statsPane

  local statsText = statsPane:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  statsText:SetPoint("TOPLEFT", 2, -4)
  statsText:SetPoint("BOTTOMRIGHT", -2, 4)
  statsText:SetJustifyH("LEFT")
  statsText:SetJustifyV("TOP")
  statsText:SetSpacing(6)
  self.statsText = statsText

  -- Options Pane
  local optPane = CreateFrame("Frame", nil, ladderCard)
  optPane:SetPoint("TOPLEFT", 10, -40)
  optPane:SetPoint("BOTTOMRIGHT", -10, 10)
  optPane:Hide()
  self.optPane = optPane

  local function MakeOptionToggle(yOffset, getLabel, onClick)
    local b = Skin.Button(optPane, nil, "ghost")
    b:SetSize(236, 28)
    b:SetPoint("TOPLEFT", 2, yOffset)
    b.refresh = function() b:SetText(getLabel()) end
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      onClick()
      b.refresh()
      UI:UpdateTopBar()
    end)
    return b
  end

  local QUEUE_MODES = { "toast", "open", "manual" }
  local QUEUE_LABELS = { toast = "Queue: Show Toast", open = "Queue: Auto-Open", manual = "Queue: Manual Only" }

  self.optButtons = {
    MakeOptionToggle(-4, function()
      return QUEUE_LABELS[WTRB.db.queueAutoBehavior or "toast"] or "Queue: Show Toast"
    end, function()
      local cur = WTRB.db.queueAutoBehavior or "toast"
      local nextIdx = 1
      for i = 1, #QUEUE_MODES do
        if QUEUE_MODES[i] == cur then nextIdx = (i % #QUEUE_MODES) + 1 break end
      end
      WTRB.db.queueAutoBehavior = QUEUE_MODES[nextIdx]
    end),
    MakeOptionToggle(-38, function()
      return "Pause in Combat: " .. (WTRB.db.pauseInCombat and "ON" or "OFF")
    end, function() WTRB.db.pauseInCombat = not WTRB.db.pauseInCombat end),
    MakeOptionToggle(-72, function()
      return "Pause on Queue Pop: " .. (WTRB.db.pauseOnQueuePop and "ON" or "OFF")
    end, function() WTRB.db.pauseOnQueuePop = not WTRB.db.pauseOnQueuePop end),
    MakeOptionToggle(-106, function()
      return "Guild Ladder Sync: " .. (WTRB.db.shareGuildScores and "ON" or "OFF")
    end, function() WTRB.db.shareGuildScores = not WTRB.db.shareGuildScores end),
    MakeOptionToggle(-140, function()
      return "Sound Effects: " .. (WTRB.db.soundEnabled and "ON" or "OFF")
    end, function() WTRB.db.soundEnabled = not WTRB.db.soundEnabled end),
    MakeOptionToggle(-174, function()
      return "Minimap Icon: " .. (WTRB.db.showMinimapButton and "SHOWN" or "HIDDEN")
    end, function()
      WTRB.db.showMinimapButton = not WTRB.db.showMinimapButton
      if WTRB.minimapButton then WTRB.minimapButton:SetShown(WTRB.db.showMinimapButton) end
    end),
  }

  -- Bottom Sidebar Card: Lore Rival Speech Bubble + LIVE 3D Rival Portrait!
  local rivalCard = CreateFrame("Frame", nil, f)
  rivalCard:SetSize(sideW, 232)
  rivalCard:SetPoint("TOPLEFT", sideX, -364)
  Skin.Panel(rivalCard, true)
  self.rivalCard = rivalCard

  -- Parchment speech bubble
  local bubble = CreateFrame("Frame", nil, rivalCard)
  bubble:SetSize(sideW - 18, 66)
  bubble:SetPoint("TOP", 0, -10)
  Skin.Fill(bubble, "BACKGROUND", -2, 0.56, 0.42, 0.22, 0.96)
  local bInner = Skin.Fill(bubble, "BACKGROUND", -1, 0.93, 0.87, 0.72, 0.98)
  bInner:ClearAllPoints()
  bInner:SetPoint("TOPLEFT", 1.5, -1.5)
  bInner:SetPoint("BOTTOMRIGHT", -1.5, 1.5)

  local quipFs = bubble:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  quipFs:SetPoint("TOPLEFT", 8, -7)
  quipFs:SetPoint("BOTTOMRIGHT", -8, 7)
  quipFs:SetJustifyH("CENTER")
  quipFs:SetJustifyV("MIDDLE")
  quipFs:SetTextColor(0.16, 0.11, 0.06)
  quipFs:SetShadowOffset(0, 0)
  self.quipFs = quipFs

  -- Live 3D Portrait of Lore Rival (Brann / Chromie / Khadgar / Cho / Millhouse)
  local rivalModel = CreateFrame("PlayerModel", nil, rivalCard)
  rivalModel:SetSize(144, 126)
  rivalModel:SetPoint("BOTTOM", 0, 26)
  rivalModel:SetScript("OnModelLoaded", function(selfModel)
    if selfModel.SetCamera then pcall(selfModel.SetCamera, selfModel, 0) end
    if selfModel.SetPortraitZoom then pcall(selfModel.SetPortraitZoom, selfModel, 0.65) end
    if selfModel.SetFacing then pcall(selfModel.SetFacing, selfModel, 0.15) end
    ApplyRevealLighting(selfModel)
  end)
  self.rivalModel = rivalModel

  -- Re-sync 3D models & lighting whenever frame is re-shown (WoW resets hidden PlayerModels!)
  f:SetScript("OnShow", function()
    if C_Timer and C_Timer.After then
      C_Timer.After(0, function()
        if not f:IsShown() then return end
        local cur = UI.match and UI.match.current
        if cur and cur.target then
          LoadEntryIntoModel(UI.model, cur.target, cur.facing)
          UI:SyncModelAppearance(UI.model)
        end
        if UI.match and UI.match.rival then
          UI.loadedRivalId = nil
          UI:LoadRivalPortrait(UI.match.rival, UI.quipFs:GetText(), nil)
        end
      end)
    end
  end)

  local rivalNameFs = rivalCard:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  rivalNameFs:SetPoint("BOTTOMLEFT", 10, 8)
  rivalNameFs:SetTextColor(1, 0.86, 0.35)
  self.rivalNameFs = rivalNameFs

  local rivalScoreFs = rivalCard:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  rivalScoreFs:SetPoint("BOTTOMRIGHT", -10, 8)
  rivalScoreFs:SetTextColor(0.35, 0.90, 1.0)
  self.rivalScoreFs = rivalScoreFs

  -- ── Frame OnUpdate Loop (Timer + Reveal Flash + 3D Orbit + Queue Clock) ───
  local queueRefreshAcc = 0
  f:SetScript("OnUpdate", function(_, elapsed)
    -- Queue clock update every 0.5s
    queueRefreshAcc = queueRefreshAcc + elapsed
    if queueRefreshAcc >= 0.5 then
      queueRefreshAcc = 0
      UI:UpdateQueuePill()
    end

    -- Flash burst fade-out
    if UI.flashAlpha > 0 then
      UI.flashAlpha = math.max(0, UI.flashAlpha - elapsed * 2.4)
      UI.flashTex:SetColorTexture(1, 0.94, 0.72, UI.flashAlpha)
      if UI.flashAlpha <= 0 then UI.flashTex:Hide() end
    end

    -- Interactive 3D drag-rotation or gentle reveal turntable
    if UI.draggingModel then
      local cx = GetCursorPosition()
      local dx = cx - UI.lastCursorX
      UI.lastCursorX = cx
      if UI.model.GetFacing and UI.model.SetFacing then
        pcall(UI.model.SetFacing, UI.model, (UI.model:GetFacing() or 0) + dx * 0.015)
      end
    elseif UI.revealSpin and UI.model.GetFacing and UI.model.SetFacing then
      pcall(UI.model.SetFacing, UI.model, (UI.model:GetFacing() or 0) + elapsed * 0.55)
    end

    -- Active round countdown timer
    local match = UI.match
    local cur = match and match.current
    if not UI.paused and match and cur and not cur.answered and cur.isTimed then
      cur.timeLeft = math.max(0, cur.timeLeft - elapsed)
      local frac = math.max(0, math.min(1, cur.timeLeft / cur.timerSec))
      UI.timerFill:SetWidth(math.max(2, 388 * frac))
      UI.timerFs:SetText(string.format("%.1fs", cur.timeLeft))

      if cur.timeLeft <= 5 then
        local pulse = 0.72 + 0.28 * math.sin(GetTime() * 12)
        UI.timerFill:SetColorTexture(0.96, 0.18, 0.24, pulse)
        local secInt = math.ceil(cur.timeLeft)
        if secInt ~= UI.lastTickSecond and secInt > 0 then
          UI.lastTickSecond = secInt
          WTRB:PlaySFX("tick")
        end
      elseif cur.timeLeft <= 10 then
        UI.timerFill:SetColorTexture(0.98, 0.58, 0.14, 0.95)
      else
        UI.timerFill:SetColorTexture(0.98, 0.78, 0.24, 0.95)
      end

      if cur.timeLeft <= 0 then
        UI:OnPickAnswer(nil) -- Time's up!
      end
    end
  end)

  return f
end

function UI:UpdateQueuePill()
  if not self.queueText then return end
  local qc = WTRB.QueueCompanion
  if qc and qc.inQueue then
    local pulse = 0.65 + 0.35 * math.sin(GetTime() * 5)
    self.queueDot:SetColorTexture(0.20, 0.95, 0.52, pulse)
    local lbl = string.upper(qc.queueLabel or "LFG")
    if #lbl > 11 then lbl = string.sub(lbl, 1, 11) end
    self.queueText:SetText(string.format("IN QUEUE · %s · %s", qc:FormatTime(qc:GetWaitSeconds()), lbl))
    self.queueText:SetTextColor(0.65, 1.0, 0.80)
  elseif self.paused and self.pauseReason then
    self.queueDot:SetColorTexture(1.0, 0.64, 0.18, 1)
    self.queueText:SetText("PAUSED · " .. string.upper(self.pauseReason))
    self.queueText:SetTextColor(1, 0.85, 0.45)
  else
    self.queueDot:SetColorTexture(0.62, 0.54, 0.78, 1)
    self.queueText:SetText("QUEUE COMPANION · READY")
    self.queueText:SetTextColor(0.84, 0.79, 0.92)
  end
end

function UI:UpdateTopBar()
  if not self.frame then return end
  local streak = self.match and self.match.streak or 0
  self.streakFs:SetText("STREAK  x" .. tostring(streak))
  if streak >= 5 then
    self.streakFs:SetTextColor(1.0, 0.36, 0.18)
  elseif streak >= 3 then
    self.streakFs:SetTextColor(1.0, 0.72, 0.20)
  else
    self.streakFs:SetTextColor(0.95, 0.84, 0.52)
  end
  self.sfxBtn:SetText((WTRB.db and WTRB.db.soundEnabled) and "SFX" or "MUTE")
  self:UpdateQueuePill()
end

function UI:RefreshModeControls()
  local curV = WTRB.db.variant or "raid-boss"
  local curM = WTRB.db.mode or "daily"
  local curD = WTRB.db.difficulty or "medium"

  for vid, btn in pairs(self.variantBtns) do
    btn:SetEnabled(vid ~= curV)
  end
  for mid, btn in pairs(self.modeBtns) do
    if mid == curM then
      btn.borderTex:SetColorTexture(1.0, 0.80, 0.28, 1)
      btn.normalTex:SetColorTexture(0.36, 0.22, 0.10, 1)
    else
      btn.borderTex:SetColorTexture(0.42, 0.32, 0.22, 0.92)
      btn.normalTex:SetColorTexture(0.09, 0.07, 0.12, 0.98)
    end
  end
  for did, btn in pairs(self.diffBtns) do
    local d = Engine.DIFFICULTIES[did]
    if did == curD then
      btn.borderTex:SetColorTexture(d.r, d.g, d.b, 1)
      btn.normalTex:SetColorTexture(d.r * 0.25, d.g * 0.25, d.b * 0.25, 1)
    else
      btn.borderTex:SetColorTexture(0.42, 0.32, 0.22, 0.92)
      btn.normalTex:SetColorTexture(0.09, 0.07, 0.12, 0.98)
    end
  end

  -- Apply Variant Theme tint & mashup logo!
  local theme = Skin.VARIANT_THEMES[curV] or Skin.VARIANT_THEMES["raid-boss"]
  self.logoTex:SetTexture(Skin.MEDIA .. theme.logo)
  if curV == "raid-boss" then
    self.sunburst:SetVertexColor(1, 1, 1, 1)
  elseif curV == "world-boss" then
    self.sunburst:SetVertexColor(0.55, 1.0, 0.78, 1)
  elseif curV == "hero" then
    self.sunburst:SetVertexColor(0.62, 0.88, 1.0, 1)
  else
    self.sunburst:SetVertexColor(1.0, 0.82, 0.56, 1)
  end
end

function UI:LoadRivalPortrait(rival, quipText, animId)
  if not rival then return end
  self.rivalNameFs:SetText(rival.name)
  self.rivalScoreFs:SetText("Rival: " .. tostring(self.match and self.match.rivalScore or 0))
  self.quipFs:SetText(quipText or ("Ready to test your Warcraft lore, " .. WTRB:GetPlayerFullName() .. "?"))

  if self.loadedRivalId ~= rival.id then
    self.loadedRivalId = rival.id
    self.rivalModel:ClearModel()
    if rival.d and rival.d > 0 then
      pcall(self.rivalModel.SetDisplayInfo, self.rivalModel, rival.d)
    end
    if self.rivalModel.SetPortraitZoom then pcall(self.rivalModel.SetPortraitZoom, self.rivalModel, 0.65) end
    if self.rivalModel.SetFacing then pcall(self.rivalModel.SetFacing, self.rivalModel, 0.15) end
    ApplyRevealLighting(self.rivalModel)
  end
  if animId and self.rivalModel.SetAnimation then
    pcall(self.rivalModel.SetAnimation, self.rivalModel, animId)
  end
end

function UI:RefreshHintPill()
  local cur = self.match and self.match.current
  if not cur then
    self.hintPill:Hide()
    return
  end
  self.hintPill:Show()
  if cur.answered then
    self.hintFs:SetTextColor(0.66, 0.94, 1.0)
    self.hintFs:SetText("3D REVEAL · DRAG TO ROTATE")
  elseif cur.usedHint then
    local expLabel = Engine.EXPANSION_LABELS[cur.target.e] or cur.target.e or "Azeroth"
    local clue = expLabel
    if cur.target.g and cur.target.g ~= "" and cur.target.g ~= expLabel then
      clue = expLabel .. " · " .. cur.target.g
    end
    self.hintFs:SetTextColor(1.0, 0.86, 0.36)
    self.hintFs:SetText("CLUE: " .. clue)
  else
    self.hintFs:SetTextColor(0.66, 0.94, 1.0)
    self.hintFs:SetText("LIVE IN-GAME 3D SILHOUETTE")
  end
end

function UI:RefreshPlaquesAndLifelines()
  local match = self.match
  local cur = match and match.current
  if not cur then return end

  for i = 1, 4 do
    local p = self.plaques[i]
    local choice = cur.choices[i]
    if choice then
      p:Show()
      p.label:SetText(choice.n)
      if cur.answered then
        p:SetEnabled(false)
        if choice.id == cur.target.id then
          p:SetPlaqueState("correct")
        elseif i == cur.selectedIndex then
          p:SetPlaqueState("wrong")
        else
          p:SetPlaqueState("eliminated")
        end
      elseif cur.eliminated[i] then
        p:SetEnabled(false)
        p:SetPlaqueState("eliminated")
      else
        p:SetEnabled(true)
        p:SetPlaqueState("idle")
      end
    else
      p:Hide()
    end
  end

  -- 50/50 lifeline button state
  local canFifty = (not cur.answered) and (not cur.usedFifty) and match.fiftyLeft > 0
  self.fiftyBtn:SetEnabled(canFifty)
  self.fiftyBtn:SetAlpha(canFifty and 1 or 0.42)
  self.fiftyBtn.countFs:SetText(Engine.DIFFICULTIES[match.difficultyId].allowFiftyFifty and ("x" .. tostring(match.fiftyLeft)) or "LOCKED")

  -- Lore Hint button state
  local canHint = (not cur.answered) and (not cur.usedHint) and match.hintLeft > 0
  self.hintBtn:SetEnabled(canHint)
  self.hintBtn:SetAlpha(canHint and 1 or 0.42)
  self.hintBtn.countFs:SetText(match.modeId == "chill" and "FREE" or ("x" .. tostring(match.hintLeft)))
end

function UI:RefreshSidebar()
  for id, btn in pairs(self.sideTabBtns) do
    btn:SetEnabled(id ~= self.sidebarTab)
  end
  self.ladderPane:SetShown(self.sidebarTab == "ladder")
  self.statsPane:SetShown(self.sidebarTab == "stats")
  self.optPane:SetShown(self.sidebarTab == "options")

  if self.sidebarTab == "ladder" then
    local entries = WTRB.GuildComms and WTRB.GuildComms:GetSortedLadder(6) or {}
    for i = 1, 6 do
      local row = self.ladderRows[i]
      local rec = entries[i]
      if rec then
        row:Show()
        row.rankFs:SetText(tostring(i))
        row.nameFs:SetText(rec.name)
        row.scoreFs:SetText(tostring(rec.score or 0))
        row.streakFs:SetText("x" .. tostring(rec.streak or 0))
        if rec.isSelf then
          row.bg:SetColorTexture(0.32, 0.20, 0.10, 0.95)
          row.nameFs:SetTextColor(1, 0.90, 0.42)
        elseif rec.isRival then
          row.bg:SetColorTexture(0.08, 0.06, 0.13, 0.72)
          row.nameFs:SetTextColor(0.68, 0.78, 0.92)
        else
          row.bg:SetColorTexture(0.11, 0.08, 0.17, 0.88)
          row.nameFs:SetTextColor(0.95, 0.92, 0.98)
        end
      else
        row:Hide()
      end
    end
  elseif self.sidebarTab == "stats" then
    local db = WTRB.db or {}
    local ans = db.totalAnswered or 0
    local cor = db.totalCorrect or 0
    local pct = ans > 0 and math.floor((cor / ans) * 100 + 0.5) or 0
    local unique = 0
    if type(db.unlockedBosses) == "table" then
      for _ in pairs(db.unlockedBosses) do unique = unique + 1 end
    end
    local key = (db.variant or "raid-boss") .. ":" .. (db.mode or "daily") .. ":" .. (db.difficulty or "medium")
    local hs = db.highScores and db.highScores[key]
    self.statsText:SetText(table.concat({
      "|cFFFFD836Lifetime Mastery|r",
      string.format("Accuracy: |cFF39E58C%d%%|r  (%d / %d)", pct, cor, ans),
      string.format("All-Time Best Streak: |cFFFF9426x%d|r", db.bestStreak or 0),
      string.format("Daily Challenge Streak: |cFF38D9FF%d days|r", db.currentDailyStreak or 0),
      string.format("Unique Bosses Identified: |cFFFFD836%d|r", unique),
      " ",
      "|cFFFFD836Current Mode Best|r",
      hs and string.format("%d pts · %d%% · %s", hs.score or 0, hs.accuracy or 0, hs.rank or "") or "No record yet — set the pace!",
    }, "\n"))
  elseif self.sidebarTab == "options" then
    for i = 1, #self.optButtons do
      self.optButtons[i].refresh()
    end
  end
end

function UI:SyncModelAppearance(selfModel)
  local cur = self.match and self.match.current
  if not cur or not cur.target then return end
  local targetModel = selfModel or self.model
  if not targetModel then return end
  ApplyModelCamera(targetModel, cur.target, cur.facing)
  if cur.answered then
    ApplyRevealLighting(targetModel)
  else
    ApplySilhouetteLighting(targetModel)
  end
end

function UI:PresentRound()
  local match = self.match
  local cur = match and match.current
  if not cur then return end

  self.summary:Hide()
  self.revealBar:Hide()
  self.timerWrap:Show()
  self.revealSpin = false
  self.draggingModel = false
  self.lastTickSecond = -1

  -- Load live 3D model and apply pure Silhouette lighting!
  -- If an older Classic client lacks this model (GetModelFileID nil), skip forward gracefully.
  local attempts = 0
  while attempts < 8 do
    LoadEntryIntoModel(self.model, cur.target, cur.facing)
    local fid = self.model.GetModelFileID and self.model:GetModelFileID() or 1
    if fid and fid ~= 0 then break end
    attempts = attempts + 1
    local skipped = Engine.NextRound(match)
    if not skipped then break end
    cur = skipped
  end
  self:SyncModelAppearance(self.model)
  if C_Timer and C_Timer.After then
    C_Timer.After(0, function()
      if UI.frame and UI.frame:IsShown() then UI:SyncModelAppearance(UI.model) end
    end)
  end

  -- Round HUD text
  local roundLabel
  if match.modeId == "endless" then
    roundLabel = string.format("ROUND %d  ·  LIVES %d/%d", match.round, match.lives, match.maxLives)
  elseif match.modeId == "chill" then
    roundLabel = string.format("CHILL ROUND %d", match.round)
  else
    roundLabel = string.format("ROUND %d / %d", match.round, match.totalRounds)
  end
  self.roundFs:SetText(roundLabel)
  self.scoreFs:SetText(string.format("%d PTS", match.score))

  if cur.isTimed then
    self.timerFill:SetWidth(388)
    self.timerFill:SetColorTexture(0.98, 0.78, 0.24, 0.95)
    self.timerFs:SetText(string.format("%.1fs", cur.timerSec))
  else
    self.timerFill:SetWidth(388)
    self.timerFill:SetColorTexture(0.24, 0.78, 0.95, 0.75)
    self.timerFs:SetText("QUEUE CHILL · NO TIMER")
  end

  self:RefreshHintPill()
  self:RefreshPlaquesAndLifelines()
  self:UpdateTopBar()
  self:LoadRivalPortrait(match.rival, "Who's hiding in those shadows? Take your best guess!", 60)
end

function UI:OnPickAnswer(choiceIndex)
  local match = self.match
  local cur = match and match.current
  if not cur or cur.answered then return end

  Engine.SubmitAnswer(match, choiceIndex)

  -- EPIC REVEAL: Clear silhouette fog, restore studio lights, trigger flash burst & Roar animation!
  ApplyRevealLighting(self.model)
  if self.model.SetAnimation then
    pcall(self.model.SetAnimation, self.model, 55) -- Battle Roar!
  end
  self.flashAlpha = 0.82
  self.flashTex:SetColorTexture(1, 0.94, 0.72, self.flashAlpha)
  self.flashTex:Show()
  self.revealSpin = true

  if cur.wasCorrect then
    WTRB:PlaySFX(match.streak >= 5 and "streak" or "correct")
    self.revealTitle:SetText("IT'S " .. string.upper(cur.target.n) .. "!  +" .. tostring(cur.pointsEarned) .. " PTS")
    self.revealTitle:SetTextColor(0.32, 0.98, 0.62)
  else
    WTRB:PlaySFX("wrong")
    local prefix = choiceIndex == nil and "TIME'S UP! IT'S " or "IT'S "
    self.revealTitle:SetText(prefix .. string.upper(cur.target.n) .. "!")
    self.revealTitle:SetTextColor(1.0, 0.36, 0.40)
  end

  local expLabel = Engine.EXPANSION_LABELS[cur.target.e] or cur.target.e or ""
  local sub = (cur.target.g and cur.target.g ~= "" and (cur.target.g .. " · ") or "") .. expLabel .. "  |  Drag 3D model to inspect!"
  self.revealSub:SetText(sub)

  self.timerWrap:Hide()
  self.revealBar:Show()
  self.nextBtn:SetText(match.finished and "View Summary" or "Next Boss ->")
  self.scoreFs:SetText(string.format("%d PTS", match.score))

  self:RefreshHintPill()
  self:RefreshPlaquesAndLifelines()
  self:UpdateTopBar()
  self:LoadRivalPortrait(match.rival, cur.rivalQuip, cur.rivalRight and 68 or 185)
  self:RefreshSidebar()
end

function UI:ShowSummary()
  local match = self.match
  if not match then return end

  local total = math.max(1, match.correct + match.wrong)
  local acc = match.correct / total
  local rankName, rankColor = Engine.ComputeRankTier(acc, match.difficultyId)
  local vInfo = WTRB.Data.Variants[match.variantId] or { title = "Who's That Raid Boss?!" }
  local diff = Engine.DIFFICULTIES[match.difficultyId] or Engine.DIFFICULTIES.medium

  self.sumKicker:SetText(string.upper(vInfo.title) .. " · " .. string.upper(diff.label))
  self.sumRank:SetText(rankName)
  self.sumRank:SetTextColor(rankColor[1], rankColor[2], rankColor[3])
  self.sumScore:SetText(string.format("FINAL SCORE: %d PTS", match.score))
  self.sumStats:SetText(string.format("Accuracy: %d/%d (%d%%)   ·   Best Streak: x%d", match.correct, total, math.floor(acc * 100 + 0.5), match.bestStreak))

  if match.rival then
    local beat = match.score >= match.rivalScore
    self.sumRival:SetText(string.format("%s %s (%d vs %d pts)",
      beat and "You defeated" or "Outscored by", match.rival.name, match.score, match.rivalScore))
  else
    self.sumRival:SetText("")
  end

  self.revealBar:Hide()
  self.timerWrap:Hide()
  self.summary:Show()
  WTRB:PlaySFX("victory")
  self:RefreshSidebar()
end

function UI:AdvanceRound()
  if not self.match then return end
  if self.match.finished then
    self:ShowSummary()
    return
  end
  Engine.NextRound(self.match)
  self:PresentRound()
end

function UI:StartNewMatch()
  self:CreateMainFrame()
  self.paused = false
  self.pauseReason = nil
  self.match = Engine.NewMatch(WTRB.db.variant, WTRB.db.mode, WTRB.db.difficulty)
  Engine.NextRound(self.match)
  self:RefreshModeControls()
  self:RefreshSidebar()
  self:PresentRound()
end

-- Public Addon Controls (ALWAYS call f:Show() before loading 3D PlayerModels so frame dimensions exist!)
function WTRB:ShowMainFrame()
  local f = UI:CreateMainFrame()
  UI.paused = false
  UI.pauseReason = nil
  if WTRB.QueueCompanion then WTRB.QueueCompanion.wasAutoHidden = false end
  f:Show()
  if not UI.match then
    UI:StartNewMatch()
  else
    UI:UpdateTopBar()
    UI:RefreshSidebar()
  end
  WTRB:PlaySFX("open")
end

function WTRB:ToggleMainFrame()
  local f = UI:CreateMainFrame()
  if f:IsShown() then
    WTRB:PlaySFX("close")
    f:Hide()
  else
    WTRB:ShowMainFrame()
  end
end

function WTRB:OpenAndStart(variantId, modeId, difficultyId)
  local f = UI:CreateMainFrame()
  if variantId and WTRB.Data.Rosters[variantId] then WTRB.db.variant = variantId end
  if modeId and Engine.MODES[modeId] then WTRB.db.mode = modeId end
  if difficultyId and Engine.DIFFICULTIES[difficultyId] then WTRB.db.difficulty = difficultyId end
  f:Show()
  UI:StartNewMatch()
  WTRB:PlaySFX("start")
end

function WTRB:SetPaused(paused, reason)
  UI.paused = paused
  UI.pauseReason = reason
  UI:UpdateQueuePill()
end

WTRB:On("LADDER_UPDATED", function()
  if UI.frame and UI.frame:IsShown() then UI:RefreshSidebar() end
end)

WTRB:On("QUEUE_CHANGED", function()
  if UI.frame and UI.frame:IsShown() then UI:UpdateQueuePill() end
end)
