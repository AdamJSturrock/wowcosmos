import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const lua = ['lua5.1', 'lua', 'luajit'].find(bin => spawnSync(bin, ['-v']).status === 0);

test('quiz stage and answers reflow when players resize or open panels', { skip: !lua && 'Lua unavailable' }, () => {
  const result = spawnSync(lua, ['-'], { cwd: root, encoding: 'utf8', input: `
    local methods = {}
    local function Frame(_, name)
      return setmetatable({ name = name, scripts = {}, points = {}, width = 0, height = 0 }, {
        __index = function(_, key) return methods[key] or function() end end,
      })
    end
    CreateFrame = Frame
    UIParent, UISpecialFrames, SlashCmdList = Frame(), {}, {}
    GameTooltip = Frame()
    tinsert = table.insert
    methods.CreateFontString, methods.CreateTexture = Frame, Frame
    function methods:SetScript(event, handler) self.scripts[event] = handler end
    function methods:SetSize(width, height)
      self.width, self.height = width, height
      if self.scripts.OnSizeChanged then self.scripts.OnSizeChanged(self, width, height) end
    end
    function methods:GetSize() return self.width, self.height end
    function methods:SetWidth(width) self.width = width end
    function methods:SetHeight(height) self.height = height end
    function methods:GetWidth() return self.width end
    function methods:GetHeight() return self.height end
    function methods:GetFrameLevel() return 1 end
    function methods:SetShown(shown) self.shown = shown end
    function methods:SetText(text) self.text = text end
    function methods:SetScale(scale) self.scale = scale end
    function methods:SetPoint(...) table.insert(self.points, { ... }) end
    function methods:ClearAllPoints() self.points = {} end
    function methods:StartSizing(point) self.sizingPoint = point end
    function methods:StopMovingOrSizing() self.sizingPoint = false end

    UIParent:SetSize(1440, 900)
    local ns = {}
    for _, file in ipairs({ "Core", "Skin", "Engine", "UI" }) do
      assert(loadfile("addon/WhosThatRaidBoss/" .. file .. ".lua"))("WhosThatRaidBoss", ns)
    end
    local addon = ns.Addon
    addon:InitDB()
    local ui = addon.UI
    local frame = ui:CreateMainFrame()
    local width, height = frame:GetSize()
    local stageWidth = ui.stage:GetWidth()
    assert(width == 1060 and height == 698 and stageWidth == 1024)
    assert(not ui.ladderCard.shown)
    ui:SetPanelsOpen(true)
    assert(ui.ladderCard.shown and ui.rivalCard.shown and ui.stage:GetWidth() < stageWidth)
    ui:SetTimerFraction(0.5)
    assert(ui.timerFill:GetWidth() == (ui.timerWrap:GetWidth() - 4) / 2)

    frame:SetSize(700, 572)
    assert(ui.stage:GetWidth() == 664 and ui.stage:GetHeight() == 308)
    assert(ui.ladderCard.shown and not ui.rivalCard.shown)
    local answer = ui.plaques[4]
    local anchor = answer.points[1]
    assert(anchor[4] + answer:GetWidth() < 700)
    assert(-anchor[5] + answer:GetHeight() < 572)

    UIParent:SetSize(640, 500)
    frame.scripts.OnEvent()
    assert(frame.scale < 1)
    assert(frame.width * frame.scale <= UIParent.width - 24)
    assert(frame.height * frame.scale <= UIParent.height - 24)
  ` });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});

test('addon progress and model filtering work with the Lua runtime', { skip: !lua && 'Lua unavailable' }, () => {
  const source = `
    SlashCmdList = {}
    function CreateFrame()
      return { RegisterEvent = function() end, SetScript = function() end }
    end

    local ns = {}
    assert(loadfile("addon/WhosThatRaidBoss/Core.lua"))("WhosThatRaidBoss", ns)
    assert(loadfile("addon/WhosThatRaidBoss/Engine.lua"))("WhosThatRaidBoss", ns)
    local addon = ns.Addon
    local engine = addon.Engine

    function GetBuildInfo() return nil, nil, nil, 110207 end
    assert(addon:IsExpansionSupported("the-war-within"))
    assert(not addon:IsExpansionSupported("midnight"))
    function GetBuildInfo() return nil, nil, nil, 120001 end
    assert(addon:IsExpansionSupported("midnight"))

    local utc = { year = 2026, month = 4, day = 2 }
    function date(format)
      assert(format == "!*t")
      return utc
    end
    function time() error("The UTC day number should not use local time") end
    assert(engine.DailyNumber() == 2)
    assert(engine.DailyNumber({ year = 2028, month = 3, day = 1 })
      - engine.DailyNumber({ year = 2028, month = 2, day = 28 }) == 2)

    WhosThatRaidBossDB = {
      dailyCompleted = { ["2026-04-01:raid-boss:medium"] = { score = 150 } },
      currentDailyStreak = 9,
      unlockedBosses = false,
    }
    addon:InitDB()
    assert(type(addon.db.unlockedBosses) == "table")
    assert(engine.GetDailyStreak() == 1)
    utc.day = 3
    assert(engine.GetDailyStreak() == 0)

    local match = {
      modeId = "daily", dateKey = "2026-04-03", variantId = "raid-boss", difficultyId = "medium",
      correct = 5, wrong = 0, score = 350, bestStreak = 5,
    }
    engine.RecordFinishedMatch(match)
    match.score = 550
    engine.RecordFinishedMatch(match)
    assert(addon.db.dailyCompleted["2026-04-03:raid-boss:medium"].score == 550)
    assert(addon.db.dailyCompleted["2026-04-01:raid-boss:medium"].score == 150)
    assert(engine.GetDailyStreak() == 1)

    utc.day = 4
    match.dateKey = "2026-04-04"
    engine.RecordFinishedMatch(match)
    match.variantId = "hero"
    engine.RecordFinishedMatch(match)
    assert(engine.GetDailyStreak() == 2)

    local cosmos = {}
    assert(loadfile("addon/WoWCosmos/Core.lua"))("WoWCosmos", cosmos)
    WoWCosmosDB = { visitedPlaces = { ["stormwind-city"] = 123 }, completedChapters = false }
    cosmos.Addon:InitDB()
    cosmos.Addon:MarkChapterCompleted("chronicle", "intro")
    assert(cosmos.Addon:IsChapterCompleted("chronicle", "intro"))
    assert(cosmos.Addon.db.visitedPlaces["stormwind-city"] == 123)
    assert(not cosmos.Addon:IsChapterCompleted("chronicle", nil))

    local messages = {}
    DEFAULT_CHAT_FRAME = { AddMessage = function(_, text) messages[#messages + 1] = text end }
    assert(loadfile("addon/WoWCosmos/AudioPlayer.lua"))("WoWCosmos", cosmos)
    assert(loadfile("addon/WoWCosmos/UI.lua"))("WoWCosmos", cosmos)
    local wc = cosmos.Addon
    local tour = {
      id = "chronicle", category = "world-chronicle",
      stops = {
        { id = "intro", placeId = "a", title = "Read this", narration = "Words." },
        { id = "second", placeId = "a", title = "Hear this", narration = "More words.", audioFile = "voice.mp3" },
      },
    }
    wc.Data.TourById.chronicle = tour
    assert(not wc.Audio:Play("chronicle", 1))
    assert(#messages == 0)
    wc.UI.selectedTourId = "chronicle"
    wc.UI.selectedStopIndex = 2
    assert(not wc:IsChapterCompleted("chronicle", "second"))
    wc.UI:ActivateSelectedChapter()
    assert(wc:IsChapterCompleted("chronicle", "second"))
    assert(not wc.Audio:IsPlaying())
    assert(wc.UI.selectedStopIndex == 2)

    local zone, combat, playing = "a", true, false
    local handlers, timers = {}, {}
    function CreateFrame()
      return {
        RegisterEvent = function() end,
        SetScript = function(_, event, fn) handlers[event] = fn end,
      }
    end
    function InCombatLockdown() return combat end
    function time() return 456 end
    C_Timer = { After = function(_, fn) timers[#timers + 1] = fn end }
    wc.Audio.IsPlaying = function() return playing end
    wc.MapLookup = {
      GetCurrentPlaceId = function() return zone end,
      GetToursForPlace = function(_, place) return place == "a" and { tour } or {} end,
    }
    wc.Skin = { Paint = function() end, ForTour = function() end }
    assert(loadfile("addon/WoWCosmos/LocationTracker.lua"))("WoWCosmos", cosmos)
    local tracker = wc.LocationTracker
    local text = { SetText = function() end }
    local toast = {
      kicker = text, title = text, subtitle = text,
      Show = function(self) self.shown = true end,
      Hide = function(self) self.shown = false end,
    }
    tracker.toastFrame = toast
    tracker:Initialize()

    tracker:EvaluateLocation()
    assert(not toast.shown and tracker.pendingPrompt and wc.db.visitedPlaces.a == 456)
    combat, playing = false, true
    handlers.OnEvent(nil, "PLAYER_REGEN_ENABLED")
    assert(not toast.shown and tracker.pendingPrompt)
    playing = false
    wc:Fire("AUDIO_STATE_CHANGED")
    assert(toast.shown and not tracker.pendingPrompt)
    local firstExpiry = timers[1]

    zone = "b"
    tracker:EvaluateLocation()
    assert(not toast.shown)
    zone = "a"
    tracker:EvaluateLocation()
    assert(toast.shown)
    firstExpiry()
    assert(toast.shown)
    zone = nil
    assert(tracker:TakePrompt() == nil)
    assert(not toast.shown)
  `;
  const result = spawnSync(lua, ['-'], { cwd: root, input: source, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});
