-- Who's That Raid Boss?! — AAA Forged-Gold & Obsidian Warcraft Arcade Skin System
local _, NS = ...
local WTRB = NS.Addon
local Skin = {}
WTRB.Skin = Skin

local MEDIA = "Interface\\AddOns\\WhosThatRaidBoss\\Media\\"
Skin.MEDIA = MEDIA

Skin.COLORS = {
  gold        = { 1.00, 0.85, 0.28 },
  goldSoft    = { 0.94, 0.79, 0.56 },
  goldBorder  = { 0.69, 0.51, 0.24 },
  crimson     = { 0.92, 0.22, 0.29 },
  emerald     = { 0.22, 0.90, 0.55 },
  cyan        = { 0.22, 0.85, 1.00 },
  amber       = { 1.00, 0.58, 0.15 },
  obsidian    = { 0.06, 0.045, 0.09 },
  obsidianMid = { 0.10, 0.075, 0.15 },
  parchment   = { 0.94, 0.87, 0.72 },
  ink         = { 0.16, 0.11, 0.07 },
  muted       = { 0.74, 0.69, 0.80 },
}

Skin.VARIANT_THEMES = {
  ["raid-boss"]  = { r = 1.00, g = 0.78, b = 0.24, logo = "LogoRaidBoss",  badge = "RAID BOSS" },
  ["world-boss"] = { r = 0.20, g = 0.90, b = 0.54, logo = "LogoWorldBoss", badge = "WORLD BOSS" },
  ["hero"]       = { r = 0.24, g = 0.84, b = 1.00, logo = "LogoHero",      badge = "HERO" },
  ["battle-pet"] = { r = 1.00, g = 0.58, b = 0.16, logo = "LogoBattlePet", badge = "BATTLE PET" },
}

local function Fill(parent, layer, sublevel, r, g, b, a)
  local tex = parent:CreateTexture(nil, layer, nil, sublevel)
  tex:SetAllPoints()
  tex:SetColorTexture(r, g, b, a)
  return tex
end

Skin.Fill = Fill

function Skin.Panel(frame, goldEdge)
  local br, bg, bb, ba = 0.52, 0.37, 0.18, 0.92
  if goldEdge then br, bg, bb, ba = 0.78, 0.58, 0.25, 0.98 end
  frame.borderTex = Fill(frame, "BACKGROUND", -8, br, bg, bb, ba)
  local inset = Fill(frame, "BACKGROUND", -7, 0.055, 0.042, 0.082, 0.97)
  inset:ClearAllPoints()
  inset:SetPoint("TOPLEFT", 1.5, -1.5)
  inset:SetPoint("BOTTOMRIGHT", -1.5, 1.5)
  frame.bgTex = inset
  return inset
end

function Skin.MainFrame(frame)
  Skin.Panel(frame, true)
  frame.bgTex:SetColorTexture(0.035, 0.027, 0.073, 0.98)
  local header = frame:CreateTexture(nil, "BACKGROUND", nil, -6)
  header:SetPoint("TOPLEFT", 2, -2)
  header:SetPoint("TOPRIGHT", -2, -2)
  header:SetHeight(78)
  header:SetColorTexture(0.08, 0.065, 0.15, 1)
  if header.SetGradient and CreateColor then
    header:SetColorTexture(1, 1, 1, 1)
    header:SetGradient("HORIZONTAL", CreateColor(0.045, 0.085, 0.18, 1), CreateColor(0.17, 0.048, 0.108, 1))
  end
end

function Skin.Button(parent, name, tone)
  local btn = CreateFrame("Button", name, parent)
  local br, bg, bb = 0.65, 0.48, 0.22
  local nr, ng, nb = 0.13, 0.095, 0.18
  local pr, pg, pb = 0.24, 0.16, 0.26
  local dr, dg, db = 0.08, 0.06, 0.11

  if tone == "primary" then
    br, bg, bb = 0.95, 0.74, 0.30
    nr, ng, nb = 0.44, 0.25, 0.08
    pr, pg, pb = 0.58, 0.34, 0.11
  elseif tone == "emerald" then
    br, bg, bb = 0.26, 0.88, 0.55
    nr, ng, nb = 0.08, 0.28, 0.18
    pr, pg, pb = 0.12, 0.38, 0.24
  elseif tone == "crimson" then
    br, bg, bb = 0.92, 0.28, 0.32
    nr, ng, nb = 0.34, 0.09, 0.12
    pr, pg, pb = 0.46, 0.12, 0.16
  elseif tone == "tab" then
    br, bg, bb = 0.58, 0.42, 0.20
    nr, ng, nb = 0.10, 0.075, 0.14
    dr, dg, db = 0.35, 0.23, 0.10
  elseif tone == "ghost" then
    br, bg, bb = 0.42, 0.32, 0.22
    nr, ng, nb = 0.09, 0.07, 0.12
  end

  btn.borderTex = Fill(btn, "BACKGROUND", -2, br, bg, bb, 0.92)
  local normal = Fill(btn, "BACKGROUND", -1, nr, ng, nb, 0.98)
  local pressed = Fill(btn, "BACKGROUND", -1, pr, pg, pb, 0.98)
  local disabled = Fill(btn, "BACKGROUND", -1, dr, dg, db, 0.95)
  for _, tex in ipairs({ normal, pressed, disabled }) do
    tex:ClearAllPoints()
    tex:SetPoint("TOPLEFT", 1, -1)
    tex:SetPoint("BOTTOMRIGHT", -1, 1)
  end
  btn:SetNormalTexture(normal)
  btn:SetPushedTexture(pressed)
  btn:SetDisabledTexture(disabled)
  btn:SetHighlightTexture(Fill(btn, "HIGHLIGHT", 0, 1.0, 0.84, 0.40, 0.18))
  btn.normalTex = normal

  local label = btn:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  local padX = (tone == "tab") and 2 or 6
  label:SetPoint("LEFT", padX, 0)
  label:SetPoint("RIGHT", -padX, 0)
  label:SetJustifyH("CENTER")
  label:SetWordWrap(false)
  btn:SetFontString(label)
  btn:SetNormalFontObject(tone == "primary" and GameFontHighlightSmall or GameFontNormalSmall)
  btn:SetHighlightFontObject(GameFontHighlightSmall)
  btn:SetDisabledFontObject(tone == "tab" and GameFontHighlightSmall or GameFontDisableSmall)
  return btn
end

-- Tactile 2x2 Forged-Gold Answer Plaque ([A], [B], [C], [D])
function Skin.AnswerPlaque(parent, letter)
  local btn = CreateFrame("Button", nil, parent)

  btn.outerBorder = Fill(btn, "BACKGROUND", -4, 0.74, 0.56, 0.24, 0.95)
  local inner = Fill(btn, "BACKGROUND", -3, 0.105, 0.082, 0.145, 0.98)
  inner:ClearAllPoints()
  inner:SetPoint("TOPLEFT", 2, -2)
  inner:SetPoint("BOTTOMRIGHT", -2, 2)
  btn.fillTex = inner

  -- Subtle top specular highlight sheen
  local sheen = btn:CreateTexture(nil, "BACKGROUND", nil, -2)
  sheen:SetPoint("TOPLEFT", 3, -3)
  sheen:SetPoint("TOPRIGHT", -3, -3)
  sheen:SetHeight(14)
  sheen:SetColorTexture(1, 0.92, 0.72, 0.07)
  btn.sheenTex = sheen

  -- Hover glow
  local hi = btn:CreateTexture(nil, "HIGHLIGHT")
  hi:SetPoint("TOPLEFT", 2, -2)
  hi:SetPoint("BOTTOMRIGHT", -2, 2)
  hi:SetColorTexture(1.0, 0.82, 0.34, 0.16)
  btn:SetHighlightTexture(hi)

  -- Letter Crest Badge on left
  local badge = CreateFrame("Frame", nil, btn)
  badge:SetSize(28, 28)
  badge:SetPoint("LEFT", 10, 0)
  badge.border = Fill(badge, "BACKGROUND", -1, 0.86, 0.66, 0.28, 0.95)
  badge.bg = Fill(badge, "BACKGROUND", 0, 0.16, 0.11, 0.20, 1)
  badge.bg:ClearAllPoints()
  badge.bg:SetPoint("TOPLEFT", 1, -1)
  badge.bg:SetPoint("BOTTOMRIGHT", -1, 1)
  local letterFs = badge:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  letterFs:SetPoint("CENTER", 0, 0)
  letterFs:SetText(letter)
  letterFs:SetTextColor(1, 0.88, 0.45)
  btn.badge = badge
  btn.letterFs = letterFs

  -- Boss Name Text
  local label = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  label:SetPoint("LEFT", badge, "RIGHT", 10, 0)
  label:SetPoint("RIGHT", -12, 0)
  label:SetJustifyH("LEFT")
  label:SetWordWrap(true)
  label:SetMaxLines(2)
  label:SetShadowColor(0, 0, 0, 0.95)
  label:SetShadowOffset(1, -1)
  btn.label = label

  function btn:SetPlaqueState(state)
    if state == "correct" then
      self.outerBorder:SetColorTexture(0.24, 0.94, 0.56, 1)
      self.fillTex:SetColorTexture(0.06, 0.27, 0.16, 0.98)
      self.badge.border:SetColorTexture(0.32, 1.0, 0.64, 1)
      self.badge.bg:SetColorTexture(0.09, 0.38, 0.22, 1)
      self.letterFs:SetTextColor(0.85, 1, 0.92)
      self.label:SetTextColor(0.92, 1, 0.94)
      self:SetAlpha(1)
    elseif state == "wrong" then
      self.outerBorder:SetColorTexture(0.95, 0.24, 0.30, 1)
      self.fillTex:SetColorTexture(0.30, 0.06, 0.09, 0.98)
      self.badge.border:SetColorTexture(1.0, 0.35, 0.40, 1)
      self.badge.bg:SetColorTexture(0.42, 0.08, 0.12, 1)
      self.letterFs:SetTextColor(1, 0.85, 0.85)
      self.label:SetTextColor(1, 0.86, 0.88)
      self:SetAlpha(1)
    elseif state == "eliminated" then
      self.outerBorder:SetColorTexture(0.28, 0.23, 0.32, 0.55)
      self.fillTex:SetColorTexture(0.055, 0.045, 0.075, 0.65)
      self.badge.border:SetColorTexture(0.30, 0.25, 0.34, 0.55)
      self.badge.bg:SetColorTexture(0.08, 0.06, 0.10, 0.65)
      self.letterFs:SetTextColor(0.45, 0.42, 0.50)
      self.label:SetTextColor(0.42, 0.39, 0.48)
      self:SetAlpha(0.42)
    else
      self.outerBorder:SetColorTexture(0.74, 0.56, 0.24, 0.95)
      self.fillTex:SetColorTexture(0.105, 0.082, 0.145, 0.98)
      self.badge.border:SetColorTexture(0.86, 0.66, 0.28, 0.95)
      self.badge.bg:SetColorTexture(0.16, 0.11, 0.20, 1)
      self.letterFs:SetTextColor(1, 0.88, 0.45)
      self.label:SetTextColor(0.97, 0.94, 0.86)
      self:SetAlpha(1)
    end
  end

  btn:SetPlaqueState("idle")
  return btn
end

-- Ornate Medallion Lifeline Button (50/50 & Lore Hint)
function Skin.LifelineButton(parent, shortTitle, subLabel)
  local btn = CreateFrame("Button", nil, parent)
  btn:SetSize(74, 92)

  btn.borderTex = Fill(btn, "BACKGROUND", -3, 0.82, 0.62, 0.26, 0.95)
  btn.fillTex = Fill(btn, "BACKGROUND", -2, 0.13, 0.09, 0.19, 0.98)
  btn.fillTex:ClearAllPoints()
  btn.fillTex:SetPoint("TOPLEFT", 2, -2)
  btn.fillTex:SetPoint("BOTTOMRIGHT", -2, 2)
  btn:SetHighlightTexture(Fill(btn, "HIGHLIGHT", 0, 1, 0.84, 0.36, 0.18))

  local topFs = btn:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  topFs:SetPoint("TOP", 0, -14)
  topFs:SetText(shortTitle)
  topFs:SetTextColor(1, 0.86, 0.32)
  btn.topFs = topFs

  local subFs = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  subFs:SetPoint("TOP", topFs, "BOTTOM", 0, -4)
  subFs:SetText(subLabel)
  subFs:SetTextColor(0.86, 0.80, 0.92)
  btn.subFs = subFs

  local countFs = btn:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  countFs:SetPoint("BOTTOM", 0, 10)
  countFs:SetTextColor(0.32, 0.92, 0.62)
  btn.countFs = countFs

  return btn
end

function Skin.EditBox(parent)
  local box = CreateFrame("EditBox", nil, parent)
  box:SetAutoFocus(false)
  box:SetFontObject(GameFontHighlightSmall)
  box:SetTextInsets(8, 8, 0, 0)
  Skin.Panel(box, true)
  return box
end

function Skin.Heading(fs, size)
  local font = fs:GetFont()
  if font then fs:SetFont(font, size, "OUTLINE") end
  fs:SetTextColor(1, 0.88, 0.42)
  fs:SetShadowColor(0.03, 0.02, 0.04, 0.98)
  fs:SetShadowOffset(1, -2)
end
