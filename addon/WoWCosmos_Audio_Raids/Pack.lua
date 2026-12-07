-- WoWCosmos Audio Pack: Raid Lore Tours
local _, packNS = ...

local function RegisterPack()
  if _G.WoWCosmos and _G.WoWCosmos.RegisterAudioPack then
    _G.WoWCosmos:RegisterAudioPack("raids", {
      addonName = "WoWCosmos_Audio_Raids",
      title = "Raid Lore Tours Audio Pack",
      basePath = "Interface\\AddOns\\WoWCosmos_Audio_Raids\\Sounds\\",
      categories = {
        ["raid-chronicle"] = true,
      },
      version = "1.1.0",
    })
  end
end

RegisterPack()
packNS.registered = true
