-- WoWCosmos Native Audio Tour Engine
-- Plays bundled MP3 narration files via PlaySoundFile with timed subtitles.

local _, NS = ...
local WoWCosmos = NS.Addon

local Audio = {
  currentTourId = nil,
  currentStopIndex = 1,
  soundHandle = nil,
  themeHandle = nil,
  playing = false,
  startedAt = 0,
  duration = 0,
  missingPack = nil,
  sentences = {},
  activeSentenceIndex = 1,
}

WoWCosmos.Audio = Audio

local tickerFrame = CreateFrame("Frame")
local elapsedAccum = 0

local function SplitSentences(text)
  local out = {}
  if not text or text == "" then return out end
  local startIdx = 1
  local len = #text
  while startIdx <= len do
    local sEnd = text:find("[%.%!%?]+%s+", startIdx)
    if sEnd then
      local punctEnd = text:find("%s+", sEnd) or sEnd
      local chunk = text:sub(startIdx, punctEnd):gsub("^%s+", ""):gsub("%s+$", "")
      if chunk ~= "" then
        table.insert(out, chunk)
      end
      startIdx = punctEnd + 1
    else
      local chunk = text:sub(startIdx):gsub("^%s+", ""):gsub("%s+$", "")
      if chunk ~= "" then
        table.insert(out, chunk)
      end
      break
    end
  end
  if #out == 0 then
    table.insert(out, text)
  end
  return out
end

function Audio:GetCurrentTour()
  if not self.currentTourId then return nil end
  return WoWCosmos.Data.TourById[self.currentTourId]
end

function Audio:GetCurrentStop()
  local tour = self:GetCurrentTour()
  if not tour or not tour.stops then return nil end
  return tour.stops[self.currentStopIndex]
end

function Audio:IsPlaying()
  return self.playing == true
end

function Audio:StopHandles()
  if self.soundHandle and StopSound then
    StopSound(self.soundHandle)
  end
  if self.themeHandle and StopSound then
    StopSound(self.themeHandle)
  end
  self.soundHandle = nil
  self.themeHandle = nil
end

function Audio:Stop(silent)
  self:StopHandles()
  self.playing = false
  tickerFrame:SetScript("OnUpdate", nil)
  if not silent then
    WoWCosmos:Fire("AUDIO_STATE_CHANGED")
  end
end

function Audio:ResolveAudioFile(tour, fileName)
  if not tour or not fileName or fileName == "" then
    return nil, nil
  end
  local pack = WoWCosmos:GetAudioPackForCategory(tour.category)
  if not pack then
    local expectedPack = (tour.category == "raid-chronicle")
      and "WoWCosmos_Audio_Raids"
      or "WoWCosmos_Audio_Chronicles"
    return nil, expectedPack
  end
  return pack.basePath .. fileName, pack.addonName
end

function Audio:Play(tourId, stopIndex)
  local tour = WoWCosmos.Data.TourById[tourId]
  if not tour or not tour.stops or #tour.stops == 0 then
    WoWCosmos:Print("Tour not found: " .. tostring(tourId))
    return false
  end

  local idx = math.max(1, math.min(stopIndex or 1, #tour.stops))
  local stop = tour.stops[idx]

  self:Stop(true)
  self.currentTourId = tour.id
  self.currentStopIndex = idx
  self.sentences = SplitSentences(stop.narration or "")
  self.activeSentenceIndex = 1
  self.duration = (stop.duration and stop.duration > 0) and stop.duration or math.max(18, math.floor(#(stop.narration or "") / 15))
  self.missingPack = nil

  local filePath, packName = self:ResolveAudioFile(tour, stop.audioFile)
  local channel = (WoWCosmos.db and WoWCosmos.db.soundChannel) or "Dialog"

  if not filePath then
    self.missingPack = packName
    self.playing = false
    if packName then
      WoWCosmos:Print(string.format(
        "Transcript loaded for '%s'. Install optional pack |cFFFFD100%s|r from CurseForge / Wago / wowcosmos.com/addon for voice narration.",
        stop.title,
        packName
      ))
    end
    WoWCosmos:Fire("AUDIO_STATE_CHANGED")
    return false
  end

  local willPlay, handle = PlaySoundFile(filePath, channel)
  if not willPlay then
    -- Fallback to Master channel if Dialog is muted/unavailable
    willPlay, handle = PlaySoundFile(filePath, "Master")
  end

  if not willPlay then
    self.missingPack = packName
    self.playing = false
    WoWCosmos:Print("Could not play audio file (ensure " .. tostring(packName) .. " was installed before launching WoW, and game sound is enabled).")
    WoWCosmos:Fire("AUDIO_STATE_CHANGED")
    return false
  end

  self.soundHandle = handle
  self.playing = true
  self.startedAt = GetTime()

  -- Optional background theme track
  if WoWCosmos.db and WoWCosmos.db.playThemeBed and tour.themeFile then
    local themePath = self:ResolveAudioFile(tour, tour.themeFile)
    if themePath then
      local okTheme, tHandle = PlaySoundFile(themePath, "Music")
      if okTheme then
        self.themeHandle = tHandle
      end
    end
  end

  elapsedAccum = 0
  tickerFrame:SetScript("OnUpdate", function(_, dt)
    elapsedAccum = elapsedAccum + dt
    if elapsedAccum < 0.15 then return end
    elapsedAccum = 0
    Audio:Tick()
  end)

  WoWCosmos:Fire("AUDIO_STATE_CHANGED")
  return true
end

function Audio:GetProgress()
  if not self.playing or self.duration <= 0 then
    return 0, self.duration or 0, 0
  end
  local elapsed = math.max(0, GetTime() - self.startedAt)
  local ratio = math.min(1, elapsed / self.duration)
  return elapsed, self.duration, ratio
end

function Audio:GetActiveSubtitle()
  if #self.sentences == 0 then return "" end
  return self.sentences[self.activeSentenceIndex] or self.sentences[1] or ""
end

function Audio:Tick()
  if not self.playing then return end
  local stop = self:GetCurrentStop()
  local tour = self:GetCurrentTour()
  if not stop or not tour then
    self:Stop()
    return
  end

  local elapsed, dur, ratio = self:GetProgress()

  -- Compute active subtitle sentence from exported timing ranges or proportional fallback
  local newIdx = 1
  if stop.ranges and #stop.ranges > 0 then
    for i = 1, #stop.ranges do
      local r = stop.ranges[i]
      if ratio >= (r[1] or 0) then
        newIdx = math.min(i, #self.sentences)
      end
    end
  elseif #self.sentences > 1 then
    newIdx = math.min(#self.sentences, math.max(1, math.floor(ratio * #self.sentences) + 1))
  end

  self.activeSentenceIndex = newIdx
  WoWCosmos:Fire("AUDIO_TICK", elapsed, dur, ratio, newIdx)

  -- Chapter finished
  if elapsed >= dur + 0.6 then
    WoWCosmos:MarkChapterCompleted(tour.id, stop.id)
    if WoWCosmos.db and WoWCosmos.db.autoAdvanceChapters and self.currentStopIndex < #tour.stops then
      self:Play(tour.id, self.currentStopIndex + 1)
    else
      self:Stop()
    end
  end
end

function Audio:NextChapter()
  local tour = self:GetCurrentTour()
  if not tour then return end
  if self.currentStopIndex < #tour.stops then
    self:Play(tour.id, self.currentStopIndex + 1)
  else
    self:Stop()
  end
end

function Audio:PrevChapter()
  local tour = self:GetCurrentTour()
  if not tour then return end
  if self.currentStopIndex > 1 then
    self:Play(tour.id, self.currentStopIndex - 1)
  else
    self:Play(tour.id, 1)
  end
end

function Audio:ReplayChapter()
  if self.currentTourId then
    self:Play(self.currentTourId, self.currentStopIndex)
  end
end
