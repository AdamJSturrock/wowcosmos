-- WoWCosmos Audio Pack: Chronicles & Sagas
local _, packNS = ...

local function RegisterPack()
  if _G.WoWCosmos and _G.WoWCosmos.RegisterAudioPack then
    _G.WoWCosmos:RegisterAudioPack("chronicles", {
      addonName = "WoWCosmos_Audio_Chronicles",
      title = "Chronicles & Sagas Audio Pack",
      basePath = "Interface\\AddOns\\WoWCosmos_Audio_Chronicles\\Sounds\\",
      categories = {
        ["expansion-story"] = true,
        ["character-saga"] = true,
        ["world-chronicle"] = true,
      },
      version = "1.1.2",
    })
  end
end

RegisterPack()
packNS.registered = true
