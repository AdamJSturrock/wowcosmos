-- Who's That Raid Boss?! — Deterministic Quiz Engine, Smart Distractors, Scoring & Lore Rival AI
-- Mirrors wowcosmos.com/boss-quiz/ rules in pure Lua 5.1.

local _, NS = ...
local WTRB = NS.Addon
local Engine = {}
WTRB.Engine = Engine

Engine.DIFFICULTIES = {
  easy = {
    id = "easy",
    label = "Easy",
    badge = "LFR Legend",
    timerSec = 25,
    showEraHint = true,
    allowFiftyFifty = true,
    twistAngle = false,
    multiplier = 1.0,
    maxBase = 1000,
    tiers = { [1] = true },
    lives = 3,
    r = 0.22, g = 0.90, b = 0.55,
  },
  medium = {
    id = "medium",
    label = "Normal",
    badge = "Normal Raider",
    timerSec = 20,
    showEraHint = false,
    allowFiftyFifty = true,
    twistAngle = false,
    multiplier = 1.25,
    maxBase = 1250,
    tiers = { [1] = true, [2] = true },
    lives = 3,
    r = 0.22, g = 0.85, b = 1.00,
  },
  hard = {
    id = "hard",
    label = "Heroic",
    badge = "Heroic Veteran",
    timerSec = 15,
    showEraHint = false,
    allowFiftyFifty = true,
    twistAngle = false,
    multiplier = 1.5,
    maxBase = 1500,
    tiers = { [1] = true, [2] = true, [3] = true },
    lives = 3,
    r = 0.96, g = 0.62, b = 0.04,
  },
  insane = {
    id = "insane",
    label = "Mythic",
    badge = "Hall of Fame",
    timerSec = 12,
    showEraHint = false,
    allowFiftyFifty = false,
    twistAngle = true,
    multiplier = 2.0,
    maxBase = 2000,
    tiers = { [1] = true, [2] = true, [3] = true, [4] = true },
    lives = 1,
    r = 1.00, g = 0.22, b = 0.34,
  },
}

Engine.DIFFICULTY_ORDER = { "easy", "medium", "hard", "insane" }

Engine.MODES = {
  daily   = { id = "daily",   label = "Daily 5",    rounds = 5,   timed = true,  fiftyUses = 1, hintUses = 2 },
  ranked  = { id = "ranked",  label = "Ranked 10",  rounds = 10,  timed = true,  fiftyUses = 2, hintUses = 3 },
  endless = { id = "endless", label = "Endless",    rounds = 999, timed = true,  fiftyUses = 2, hintUses = 3 },
  chill   = { id = "chill",   label = "Queue Chill",rounds = 999, timed = false, fiftyUses = 99, hintUses = 99 },
}

Engine.MODE_ORDER = { "daily", "ranked", "endless", "chill" }

Engine.VARIANT_ORDER = { "raid-boss", "world-boss", "hero", "battle-pet" }

Engine.EXPANSION_LABELS = {
  classic = "Classic",
  ["burning-crusade"] = "The Burning Crusade",
  wrath = "Wrath of the Lich King",
  cataclysm = "Cataclysm",
  mists = "Mists of Pandaria",
  warlords = "Warlords of Draenor",
  legion = "Legion",
  ["battle-for-azeroth"] = "Battle for Azeroth",
  shadowlands = "Shadowlands",
  dragonflight = "Dragonflight",
  ["the-war-within"] = "The War Within",
  midnight = "Midnight",
}

-- Pure Lua 5.1 deterministic hash & LCG PRNG (no bitop dependency required)
function Engine.HashSeed(str)
  str = tostring(str or "")
  local h = 2166136261
  for i = 1, #str do
    h = (h * 16777619 + string.byte(str, i)) % 2147483647
  end
  return h
end

function Engine.CreateRng(seed)
  local state = tonumber(seed) or Engine.HashSeed(seed)
  state = math.floor(math.abs(state)) % 2147483647
  if state == 0 then state = 1337 end
  return function()
    state = (state * 48271) % 2147483647
    return state / 2147483647
  end
end

-- Convert a UTC calendar date into a day number without using local time or DST.
local DAYS_BEFORE_MONTH = { 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334 }

local function CalendarDay(year, month, day)
  local previousYear = year - 1
  local leap = year % 4 == 0 and (year % 100 ~= 0 or year % 400 == 0)
  return previousYear * 365 + math.floor(previousYear / 4) - math.floor(previousYear / 100)
    + math.floor(previousYear / 400) + DAYS_BEFORE_MONTH[month] + day + (leap and month > 2 and 1 or 0)
end

local DAILY_EPOCH = CalendarDay(2026, 4, 1)

function Engine.UtcDateKey(d)
  d = d or date("!*t")
  return string.format("%04d-%02d-%02d", d.year, d.month, d.day)
end

function Engine.DailyNumber(d)
  d = d or date("!*t")
  return math.max(1, CalendarDay(d.year, d.month, d.day) - DAILY_EPOCH + 1)
end

function Engine.GetDailyStreak()
  local d = date("!*t")
  local currentDay = CalendarDay(d.year, d.month, d.day)
  -- Use saved results so existing users also see their actual consecutive days.
  local completed = {}
  for key in pairs(WTRB.db and WTRB.db.dailyCompleted or {}) do
    if type(key) == "string" then
      local year, month, day = key:match("^(%d%d%d%d)%-(%d%d)%-(%d%d):")
      year, month, day = tonumber(year), tonumber(month), tonumber(day)
      if year and month and DAYS_BEFORE_MONTH[month] and day >= 1 and day <= 31 then
        completed[CalendarDay(year, month, day)] = true
      end
    end
  end
  if not completed[currentDay] then currentDay = currentDay - 1 end
  local streak = 0
  while completed[currentDay] do
    streak = streak + 1
    currentDay = currentDay - 1
  end
  return streak
end

local function Shuffle(list, rng)
  local copy = {}
  for i = 1, #list do copy[i] = list[i] end
  for i = #copy, 2, -1 do
    local j = math.floor(rng() * i) + 1
    copy[i], copy[j] = copy[j], copy[i]
  end
  return copy
end

-- Get client-compatible roster for a variant + difficulty
function Engine.GetPool(variantId, difficultyId)
  local raw = WTRB.Data.Rosters[variantId] or {}
  local diff = Engine.DIFFICULTIES[difficultyId] or Engine.DIFFICULTIES.medium
  local supported = {}
  local tiered = {}

  for i = 1, #raw do
    local item = raw[i]
    if WTRB:IsExpansionSupported(item.e) then
      table.insert(supported, item)
      if diff.tiers[item.t or 2] then
        table.insert(tiered, item)
      end
    end
  end

  if #tiered >= 12 then
    return tiered, supported
  end
  return supported, supported
end

-- Build 4 smart multiple-choice options for a target boss
function Engine.BuildChoices(target, allItems, difficultyId, roundSeed)
  local rng = Engine.CreateRng(roundSeed)
  local candidates = {}
  local seenNames = { [target.n:lower()] = true }

  for i = 1, #allItems do
    local item = allItems[i]
    local lower = item.n:lower()
    if item.id ~= target.id and not seenNames[lower] then
      seenNames[lower] = true
      local weight = 1
      if difficultyId == "easy" then
        -- Distinct cross-era choices on Easy
        if item.e ~= target.e then weight = weight + 4 end
        if item.g ~= target.g then weight = weight + 2 end
        if (item.t or 2) == 1 then weight = weight + 3 end
      elseif difficultyId == "medium" then
        if item.e == target.e then weight = weight + 2 end
        if (item.t or 2) <= 2 then weight = weight + 2 end
      else
        -- Hard & Insane: prefer same raid/family, same expansion, same size class!
        if item.g == target.g then weight = weight + 9 end
        if item.e == target.e then weight = weight + 5 end
        if item.sc == target.sc then weight = weight + 3 end
        if item.h == target.h then weight = weight + 2 end
      end
      table.insert(candidates, { item = item, score = weight + rng() * 6 })
    end
  end

  table.sort(candidates, function(a, b) return a.score > b.score end)

  local picks = { target }
  for i = 1, math.min(3, #candidates) do
    table.insert(picks, candidates[i].item)
  end

  return Shuffle(picks, rng)
end

-- Compute score for an answer
function Engine.ScoreAnswer(correct, timeLeft, timerSec, streak, difficultyId, usedFifty, usedHint, isTimed)
  if not correct then return 0 end
  local diff = Engine.DIFFICULTIES[difficultyId] or Engine.DIFFICULTIES.medium
  local speedFrac = 0.65
  if isTimed and timerSec and timerSec > 0 then
    speedFrac = math.max(0, math.min(1, timeLeft / timerSec))
  end
  local base = 500 + math.floor(500 * speedFrac)
  local streakBonus = math.min(500, math.max(0, (streak - 1)) * 75)
  local raw = math.floor((base + streakBonus) * diff.multiplier)
  if usedFifty then raw = math.floor(raw * 0.85) end
  if usedHint then raw = math.floor(raw * 0.90) end
  return math.max(100, raw)
end

function Engine.ComputeRankTier(accuracy, difficultyId)
  if accuracy >= 0.95 and (difficultyId == "insane" or difficultyId == "hard") then
    return "Mythic World First", { 1.00, 0.50, 0.12 }
  elseif accuracy >= 0.90 then
    return "Cutting Edge", { 0.84, 0.45, 1.00 }
  elseif accuracy >= 0.75 then
    return "Ahead of the Curve", { 0.22, 0.85, 1.00 }
  elseif accuracy >= 0.55 then
    return "Heroic Raider", { 0.22, 0.90, 0.55 }
  elseif accuracy >= 0.35 then
    return "Normal Raider", { 1.00, 0.85, 0.28 }
  else
    return "LFR Tourist", { 0.74, 0.69, 0.80 }
  end
end

-- Simulate the active Lore Rival for this round
function Engine.SimulateRival(rival, target, difficultyId, roundSeed)
  if not rival then return false, "" end
  local rng = Engine.CreateRng(roundSeed .. ":rival:" .. rival.id)
  local skill = rival.skill or 0.75
  if rival.exps and rival.exps[target.e] then
    skill = math.min(0.95, skill + 0.12)
  end
  if difficultyId == "easy" then skill = math.min(0.96, skill + 0.10)
  elseif difficultyId == "hard" then skill = math.max(0.35, skill - 0.08)
  elseif difficultyId == "insane" then skill = math.max(0.25, skill - 0.18) end

  local right = rng() < skill
  local quip = right and rival.qOk or rival.qNo
  return right, quip
end

-- Start a fresh match state object
function Engine.NewMatch(variantId, modeId, difficultyId)
  variantId = WTRB.Data.Rosters[variantId] and variantId or "raid-boss"
  modeId = Engine.MODES[modeId] and modeId or "daily"
  difficultyId = Engine.DIFFICULTIES[difficultyId] and difficultyId or "medium"

  local mode = Engine.MODES[modeId]
  local diff = Engine.DIFFICULTIES[difficultyId]
  local pool, fullPool = Engine.GetPool(variantId, difficultyId)

  local matchDate = date("!*t")
  local dateKey = Engine.UtcDateKey(matchDate)
  local seed
  if modeId == "daily" then
    seed = Engine.HashSeed("wtrb:daily:" .. dateKey .. ":" .. variantId .. ":" .. difficultyId)
  else
    seed = Engine.HashSeed("wtrb:" .. modeId .. ":" .. tostring(time()) .. ":" .. tostring(math.random(1, 999999)))
  end

  local rng = Engine.CreateRng(seed)
  local deck = Shuffle(pool, rng)

  -- Pick a charismatic Lore Rival for this match
  local rivals = WTRB.Data.Rivals or {}
  local rival = #rivals > 0 and rivals[math.floor(rng() * #rivals) + 1] or nil

  local totalRounds = mode.rounds
  if modeId ~= "endless" and modeId ~= "chill" then
    totalRounds = math.min(totalRounds, #deck)
  end

  local state = {
    variantId = variantId,
    modeId = modeId,
    difficultyId = difficultyId,
    seed = seed,
    dateKey = dateKey,
    dailyNum = Engine.DailyNumber(matchDate),
    deck = deck,
    deckPos = 0,
    fullPool = fullPool,
    round = 0,
    totalRounds = totalRounds,
    score = 0,
    correct = 0,
    wrong = 0,
    streak = 0,
    bestStreak = 0,
    lives = diff.lives,
    maxLives = diff.lives,
    fiftyLeft = diff.allowFiftyFifty and mode.fiftyUses or 0,
    hintLeft = mode.hintUses,
    rival = rival,
    rivalScore = 0,
    rivalCorrect = 0,
    finished = false,
    current = nil,
  }

  return state
end

function Engine.NextRound(match)
  if match.finished then return nil end
  if match.modeId ~= "endless" and match.modeId ~= "chill" and match.round >= match.totalRounds then
    match.finished = true
    return nil
  end
  if match.modeId == "endless" and match.lives <= 0 then
    match.finished = true
    return nil
  end

  match.round = match.round + 1
  match.deckPos = match.deckPos + 1
  if match.deckPos > #match.deck then
    local rng = Engine.CreateRng(match.seed + match.round * 31)
    match.deck = Shuffle(match.deck, rng)
    match.deckPos = 1
  end

  local target = match.deck[match.deckPos]
  local diff = Engine.DIFFICULTIES[match.difficultyId]
  local mode = Engine.MODES[match.modeId]
  local roundSeed = tostring(match.seed) .. ":r" .. tostring(match.round)
  local choices = Engine.BuildChoices(target, match.fullPool, match.difficultyId, roundSeed)

  local facing = 0.25
  if diff.twistAngle then
    local rng = Engine.CreateRng(roundSeed .. ":angle")
    facing = (rng() * 3.8) + 1.1 -- Dramatic off-angle silhouette on Mythic/Insane!
  end

  match.current = {
    target = target,
    choices = choices,
    timerSec = diff.timerSec,
    timeLeft = diff.timerSec,
    isTimed = mode.timed,
    facing = facing,
    answered = false,
    selectedIndex = nil,
    wasCorrect = false,
    pointsEarned = 0,
    usedFifty = false,
    usedHint = diff.showEraHint,
    eliminated = {},
    rivalRight = false,
    rivalQuip = "",
  }

  return match.current
end

function Engine.ApplyFiftyFifty(match)
  local cur = match and match.current
  if not cur or cur.answered or cur.usedFifty or match.fiftyLeft <= 0 then return false end
  local wrongIdx = {}
  for i = 1, #cur.choices do
    if cur.choices[i].id ~= cur.target.id then
      table.insert(wrongIdx, i)
    end
  end
  local rng = Engine.CreateRng(tostring(match.seed) .. ":5050:" .. tostring(match.round))
  wrongIdx = Shuffle(wrongIdx, rng)
  cur.eliminated[wrongIdx[1]] = true
  if wrongIdx[2] then cur.eliminated[wrongIdx[2]] = true end
  cur.usedFifty = true
  match.fiftyLeft = match.fiftyLeft - 1
  return true
end

function Engine.ApplyHint(match)
  local cur = match and match.current
  if not cur or cur.answered or cur.usedHint or match.hintLeft <= 0 then return false end
  cur.usedHint = true
  match.hintLeft = match.hintLeft - 1
  return true
end

function Engine.SubmitAnswer(match, choiceIndex)
  local cur = match and match.current
  if not cur or cur.answered then return nil end

  cur.answered = true
  cur.selectedIndex = choiceIndex
  local chosen = choiceIndex and cur.choices[choiceIndex] or nil
  local isCorrect = chosen ~= nil and chosen.id == cur.target.id
  cur.wasCorrect = isCorrect

  if isCorrect then
    match.correct = match.correct + 1
    match.streak = match.streak + 1
    if match.streak > match.bestStreak then
      match.bestStreak = match.streak
    end
    local pts = Engine.ScoreAnswer(
      true, cur.timeLeft, cur.timerSec, match.streak,
      match.difficultyId, cur.usedFifty, cur.usedHint, cur.isTimed
    )
    cur.pointsEarned = pts
    match.score = match.score + pts

    -- Reward an extra 50/50 every 5 streak in Endless (except Insane)
    if match.modeId == "endless" and match.streak % 5 == 0 and Engine.DIFFICULTIES[match.difficultyId].allowFiftyFifty then
      match.fiftyLeft = match.fiftyLeft + 1
    end
  else
    match.wrong = match.wrong + 1
    match.streak = 0
    cur.pointsEarned = 0
    if match.modeId == "endless" then
      match.lives = math.max(0, match.lives - 1)
    end
  end

  -- Simulate Lore Rival
  local rRight, rQuip = Engine.SimulateRival(match.rival, cur.target, match.difficultyId, tostring(match.seed) .. ":r" .. tostring(match.round))
  cur.rivalRight = rRight
  cur.rivalQuip = rQuip
  if rRight then
    match.rivalCorrect = match.rivalCorrect + 1
    match.rivalScore = match.rivalScore + math.floor(850 * Engine.DIFFICULTIES[match.difficultyId].multiplier)
  end

  -- Persist lifetime stats
  if WTRB.db then
    WTRB.db.totalAnswered = (WTRB.db.totalAnswered or 0) + 1
    if isCorrect then
      WTRB.db.totalCorrect = (WTRB.db.totalCorrect or 0) + 1
      WTRB.db.unlockedBosses[cur.target.id] = (WTRB.db.unlockedBosses[cur.target.id] or 0) + 1
    end
    if match.bestStreak > (WTRB.db.bestStreak or 0) then
      WTRB.db.bestStreak = match.bestStreak
    end
  end

  -- Check match completion
  local isLast = (match.modeId ~= "endless" and match.modeId ~= "chill" and match.round >= match.totalRounds)
    or (match.modeId == "endless" and match.lives <= 0)

  if isLast then
    match.finished = true
    Engine.RecordFinishedMatch(match)
  end

  return cur
end

function Engine.RecordFinishedMatch(match)
  if not WTRB.db then return end
  local total = math.max(1, match.correct + match.wrong)
  local acc = match.correct / total
  local rankName = Engine.ComputeRankTier(acc, match.difficultyId)
  local key = match.variantId .. ":" .. match.modeId .. ":" .. match.difficultyId
  local prev = WTRB.db.highScores[key]
  if not prev or match.score > (prev.score or 0) then
    WTRB.db.highScores[key] = {
      score = match.score,
      accuracy = math.floor(acc * 100 + 0.5),
      bestStreak = match.bestStreak,
      rank = rankName,
      date = match.dateKey,
    }
  end

  if match.modeId == "daily" then
    local dKey = match.dateKey .. ":" .. match.variantId .. ":" .. match.difficultyId
    local previousDaily = WTRB.db.dailyCompleted[dKey]
    if not previousDaily or match.score > (previousDaily.score or 0) then
      WTRB.db.dailyCompleted[dKey] = {
        score = match.score,
        correct = match.correct,
        total = total,
        rank = rankName,
      }
    end
  end

  if WTRB.GuildComms and WTRB.GuildComms.BroadcastScore then
    WTRB.GuildComms:BroadcastScore(match.score, match.bestStreak, match.variantId, rankName)
  end
end
