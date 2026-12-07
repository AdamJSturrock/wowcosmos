local _, NS = ...
local Skin = {}
NS.Addon.Skin = Skin

local media = "Interface\\AddOns\\WoWCosmos\\Media\\"
local art = NS.Addon.Art
local locale = GetLocale()
local latinHeadings = locale ~= "zhCN" and locale ~= "zhTW" and locale ~= "koKR" and locale ~= "ruRU"

local function Fill(parent, layer, sublevel, r, g, b, a)
  local texture = parent:CreateTexture(nil, layer, nil, sublevel)
  texture:SetAllPoints()
  texture:SetColorTexture(r, g, b, a)
  return texture
end

function Skin.Panel(frame)
  Fill(frame, "BACKGROUND", -8, 0.52, 0.35, 0.20, 1)
  local inset = Fill(frame, "BACKGROUND", -7, 0.023, 0.047, 0.077, 1)
  inset:ClearAllPoints()
  inset:SetPoint("TOPLEFT", 1, -1)
  inset:SetPoint("BOTTOMRIGHT", -1, 1)
  local grain = frame:CreateTexture(nil, "BACKGROUND", nil, -6)
  grain:SetAllPoints(inset)
  grain:SetTexture(media .. "AtlasFrame")
  grain:SetTexCoord(0.20, 0.80, 0.20, 0.80)
  grain:SetAlpha(0.56)
end

function Skin.Frame(frame)
  Skin.Panel(frame)
  local background = frame:CreateTexture(nil, "BACKGROUND", nil, -5)
  background:SetAllPoints()
  background:SetTexture(media .. "AtlasFrame")
end

local function ControlFace(parent, state)
  local texture = parent:CreateTexture(nil, "BACKGROUND", nil, -1)
  local row = art.Controls[state]
  texture:SetAllPoints()
  texture:SetTexture(media .. "AtlasControls")
  texture:SetTexCoord(0, 1, (row + 0.5) / 256, (row + 63.5) / 256)
  return texture
end

function Skin.Button(parent, name, tone)
  local button = CreateFrame("Button", name, parent)
  button:SetNormalTexture(ControlFace(button, tone == "primary" and "primary" or "normal"))
  button:SetPushedTexture(ControlFace(button, "selected"))
  button:SetDisabledTexture(ControlFace(button, tone == "tab" and "selected" or "disabled"))
  button:SetHighlightTexture(Fill(button, "HIGHLIGHT", 0, 0.92, 0.78, 0.46, 0.15))
  local label = button:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  label:SetPoint("LEFT", 4, 0)
  label:SetPoint("RIGHT", -4, 0)
  label:SetJustifyH("CENTER")
  label:SetWordWrap(false)
  button:SetFontString(label)
  button:SetNormalFontObject(GameFontNormalSmall)
  button:SetHighlightFontObject(GameFontHighlightSmall)
  button:SetDisabledFontObject(tone == "tab" and GameFontHighlightSmall or GameFontDisableSmall)
  return button
end

function Skin.EditBox(parent, hint)
  local box = CreateFrame("EditBox", nil, parent)
  box:SetAutoFocus(false)
  box:SetFontObject(GameFontHighlightSmall)
  box:SetTextInsets(8, 8, 0, 0)
  Skin.Panel(box)
  local focus = Fill(box, "BACKGROUND", -5, 0.80, 0.57, 0.31, 0.30)
  focus:Hide()
  box:HookScript("OnEditFocusGained", function() focus:Show() end)
  box:HookScript("OnEditFocusLost", function() focus:Hide() end)
  if hint then
    local ghost = box:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
    ghost:SetPoint("LEFT", 8, 0)
    ghost:SetTextColor(0.68, 0.75, 0.80)
    ghost:SetText(hint)
    box:HookScript("OnTextChanged", function(self) ghost:SetShown(self:GetText() == "") end)
  end
  return box
end

function Skin.Scroll(parent, name)
  local scroll = CreateFrame("ScrollFrame", name, parent)
  local rail = CreateFrame("Slider", nil, parent)
  rail:SetFrameLevel(scroll:GetFrameLevel() + 1)
  rail:SetOrientation("VERTICAL")
  rail:SetWidth(10)
  rail:SetPoint("TOPLEFT", scroll, "TOPRIGHT", 7, 0)
  rail:SetPoint("BOTTOMLEFT", scroll, "BOTTOMRIGHT", 7, 0)
  rail:SetHitRectInsets(-3, -3, 0, 0)
  rail:SetMinMaxValues(0, 1)
  Skin.Panel(rail)
  local thumb = rail:CreateTexture(nil, "ARTWORK")
  thumb:SetSize(8, 27)
  thumb:SetColorTexture(0.66, 0.42, 0.25, 1)
  rail:SetThumbTexture(thumb)
  rail:Hide()

  rail:SetScript("OnValueChanged", function(_, value)
    if scroll:GetVerticalScroll() ~= value then scroll:SetVerticalScroll(value) end
  end)
  scroll:SetScript("OnScrollRangeChanged", function(self, _, vertical)
    if vertical > 0 then
      rail:SetMinMaxValues(0, vertical)
      rail:SetValue(self:GetVerticalScroll())
      rail:Show()
    else
      rail:Hide()
    end
  end)
  scroll:SetScript("OnVerticalScroll", function(_, value) rail:SetValue(value) end)
  scroll:EnableMouseWheel(true)
  scroll:SetScript("OnMouseWheel", function(self, delta)
    local target = self:GetVerticalScroll() - delta * 36
    self:SetVerticalScroll(math.max(0, math.min(self:GetVerticalScrollRange(), target)))
  end)
  return scroll
end

function Skin.Checkbox(parent, label)
  local check = CreateFrame("CheckButton", nil, parent)
  check:SetSize(472, 24)
  local plate = ControlFace(check, "normal")
  plate:ClearAllPoints()
  plate:SetSize(19, 19)
  plate:SetPoint("LEFT")
  local tick = check:CreateTexture(nil, "ARTWORK")
  tick:SetSize(22, 22)
  tick:SetPoint("CENTER", plate)
  tick:SetTexture("Interface\\Buttons\\UI-CheckBox-Check")
  check:SetCheckedTexture(tick)
  check:SetHighlightTexture(Fill(check, "HIGHLIGHT", 0, 0.95, 0.71, 0.40, 0.12))
  local text = check:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  text:SetPoint("LEFT", plate, "RIGHT", 8, 0)
  text:SetPoint("RIGHT", check, "RIGHT", -4, 0)
  text:SetJustifyH("LEFT")
  text:SetText(label)
  return check
end

function Skin.Row(parent, width, height)
  local row = CreateFrame("Button", nil, parent)
  row:SetSize(width, height)
  row.bg = Fill(row, "BACKGROUND", -2, 0.055, 0.104, 0.16, 1)
  row:SetHighlightTexture(Fill(row, "HIGHLIGHT", 0, 0.97, 0.72, 0.42, 0.14))
  row.mark = row:CreateTexture(nil, "ARTWORK")
  row.mark:SetPoint("TOPLEFT")
  row.mark:SetPoint("BOTTOMLEFT")
  row.mark:SetWidth(2)
  row.mark:SetColorTexture(0.83, 0.55, 0.28, 1)
  return row
end

function Skin.SelectRow(row, selected)
  if selected then
    row.bg:SetColorTexture(0.12, 0.23, 0.29, 1)
  else
    row.bg:SetColorTexture(0.055, 0.104, 0.16, 1)
  end
  row.mark:SetShown(selected)
end

function Skin.Art(parent, sublevel)
  return parent:CreateTexture(nil, "ARTWORK", nil, sublevel or -3)
end

function Skin.ArtBorder(parent, picture, sublevel)
  local edge = parent:CreateTexture(nil, "ARTWORK", nil, sublevel or -4)
  edge:SetPoint("TOPLEFT", picture, "TOPLEFT", -1, 1)
  edge:SetPoint("BOTTOMRIGHT", picture, "BOTTOMRIGHT", 1, -1)
  edge:SetColorTexture(0.61, 0.43, 0.25, 0.9)
end

function Skin.Banner(parent, width, height, x, y, header)
  local picture = Skin.Art(parent)
  picture:SetPoint("TOPLEFT", parent, "TOPLEFT", x, y)
  picture:SetSize(width, height)
  Skin.Paint(picture, nil, width, height)
  Skin.ArtBorder(parent, picture)

  local shade = parent:CreateTexture(nil, "ARTWORK", nil, -2)
  shade:SetAllPoints(picture)
  shade:SetColorTexture(0.021, 0.046, 0.078, 0.42)
  if shade.SetGradient and CreateColor then
    shade:SetColorTexture(1, 1, 1, 1)
    shade:SetGradient(header and "HORIZONTAL" or "VERTICAL",
      CreateColor(0.021, 0.046, 0.078, header and 0.68 or 0.99),
      CreateColor(0.021, 0.046, 0.078, 0.05))
  end
  return picture
end

function Skin.Paint(picture, cell, width, height)
  local aspect = width / height
  local sourceAspect = cell and 2 or 3
  local u = math.min(1, aspect / sourceAspect)
  local v = math.min(1, sourceAspect / aspect)
  local left, top = (1 - u) / 2, (1 - v) / 2
  if cell then
    picture:SetTexture(media .. cell[1])
    local tileWidth = cell[4] or 256
    local tileHeight = tileWidth / sourceAspect
    local sheetHeight = cell[5] or 1024
    -- Keep subpixel samples inside this illustration's tile.
    picture:SetTexCoord(
      (cell[2] + 0.5 + (tileWidth - 1) * left) / 1024,
      (cell[2] + 0.5 + (tileWidth - 1) * (left + u)) / 1024,
      (cell[3] + 0.5 + (tileHeight - 1) * top) / sheetHeight,
      (cell[3] + 0.5 + (tileHeight - 1) * (top + v)) / sheetHeight
    )
  else
    picture:SetTexture(media .. "Observatory")
    left, top = (1 - u) * art.ObservatoryFocus[1], (1 - v) * art.ObservatoryFocus[2]
    picture:SetTexCoord(left, left + u, top, top + v)
  end
end

function Skin.ForTour(tourId)
  return art.FeaturedTours[tourId] or art.Tours[tourId]
end

function Skin.ForPlace(placeId)
  return art.FeaturedPlaces[placeId] or art.Places[placeId]
end

function Skin.Heading(label, size)
  if not latinHeadings or not label:SetFont(media .. "Cinzel.ttf", size, "") then
    local font = label:GetFont()
    if font then label:SetFont(font, size, "") end
  end
  label:SetTextColor(1, 0.88, 0.66)
  label:SetShadowColor(0.01, 0.025, 0.045, 0.95)
  label:SetShadowOffset(1, -2)
end
