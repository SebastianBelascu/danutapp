# PRD — FIFA World Cup 2026 Prediction Contest

## Project Overview

Build a dedicated web application for a single prediction contest for the FIFA World Cup 2026.

This is **not** a multi-tenant platform where users create their own competitions. The application exists solely for one competition: FIFA World Cup 2026.

The system must allow participants to:

* Register before a configurable deadline
* Choose the predicted World Cup winner
* Submit score predictions for matches
* Earn points automatically based on official results
* View rankings and leaderboard

The application must automatically synchronize matches, schedules, statuses and results from a football data API.

---

# User Roles

## Administrator

Can:

* Configure contest settings
* Set registration deadline
* Manage participants
* Manage contest rules
* Configure football API integration
* Manually correct results if API fails
* Validate tournament winner
* Recalculate rankings
* Monitor synchronization logs

## Participant

Can:

* Log in
* Choose predicted champion
* Submit match predictions
* Modify predictions before deadline
* View rankings
* View earned points
* View Top 3 leaderboard

---

# Core Business Rules

## Registration

Participants can register only before:

```text
contest.registrationDeadline
```

After the deadline:

* Registrations are automatically closed
* No new users can join
* Only administrators may manually add participants

---

# Champion Selection

Immediately after first login:

1. Participant must choose one team as predicted World Cup winner.
2. User cannot access prediction pages before selecting a champion.
3. Selection is permanently locked after saving.
4. Selection must be made before tournament start.

### Champion Scoring

```text
Correct champion = +10 points
Wrong champion = +0 points
```

---

# Match Predictions

Participants predict exact score.

Example:

```text
Brazil 2 - 1 Germany
```

Predictions may be edited until the prediction deadline.

After deadline:

* Prediction becomes locked
* Prediction remains visible
* Prediction can no longer be modified

---

# Match Scoring System

## Exact Score

Example:

```text
Prediction: 2-1
Result: 2-1
```

Points:

```text
3 points
```

---

## Correct Outcome

Example:

```text
Prediction: 2-1
Result: 1-0
```

Both indicate:

```text
Home team wins
```

Points:

```text
1 point
```

---

## Incorrect Outcome

Example:

```text
Prediction: 2-1
Result: 0-1
```

Points:

```text
0 points
```

---

# Total Scoring Formula

```text
Total Score =
Match Points +
Champion Bonus
```

Where:

```text
Champion Bonus = 10 or 0
```

---

# Ranking Rules

Ranking order:

1. Total Points DESC
2. Exact Scores Count DESC
3. Correct Outcomes Count DESC

If all three values are equal:

* Participants share the same rank

---

# Leaderboard

Home page must display:

## Top 3 Participants

For each participant:

* Rank
* Name
* Total Points
* Exact Scores Count
* Correct Outcomes Count
* Selected Champion (optional)

Leaderboard must update automatically whenever:

* A match result changes
* Points are recalculated
* Champion is validated

---

# Match Data Synchronization

The system must integrate with a football data API.

Recommended providers:

* API-Football
* SportMonks
* Football Data API

The system must automatically import:

```text
Home Team
Away Team
Kickoff Time
Match Date
Venue
City
Timezone
UTC Kickoff
Status
Final Score
```

### Match Statuses

```text
scheduled
live
finished
```

---

# Timezone Requirements (CRITICAL)

World Cup matches are played across multiple timezones.

The application MUST NOT use fixed offsets.

## Internal Storage

Store every kickoff time in UTC.

```text
kickoffUtc
```

## User Display

Convert dynamically to:

```text
Europe/Bucharest
```

Recommended libraries:

```text
date-fns-tz
luxon
```

Never manually add or subtract hours.

---

# Prediction Deadline Rule

Prediction deadline:

```text
kickoffUtc - 1 hour
```

Store deadline internally in UTC.

Display deadline in:

```text
Europe/Bucharest
```

Example:

```text
Kickoff Romania Time:
22:00

Prediction Deadline:
21:00
```

---

# Automatic Result Processing

A scheduled background job should:

1. Fetch updated matches
2. Detect completed matches
3. Import official score
4. Recalculate predictions
5. Recalculate rankings
6. Refresh leaderboard

If API fails:

Administrator can:

* Manually enter result
* Manually correct result

Any change triggers:

```typescript
recalculateAllRankings()
```

---

# Required Pages

## Authentication

* Login
* Forgot Password (optional)

---

## Champion Selection

Displayed only if champion has not yet been selected.

---

## Dashboard

Displays:

* Contest information
* Upcoming matches
* Top 3 leaderboard
* Personal statistics

---

## Predictions Page

For each match:

```text
Team A vs Team B
Kickoff (Romania Time)
Prediction Deadline
Score Inputs
Save Button
Status
```

Statuses:

```text
Open
Locked
Finished
```

---

## Results Page

Displays:

* Official result
* User prediction
* Points earned

---

## Full Ranking Page

Displays all participants ordered according to ranking rules.

---

## Rules Page

Displays contest rules and scoring system.

---

## Admin Panel

Manage:

* Participants
* Registrations
* Matches
* Synchronization
* Manual Results
* Contest Settings
* Rules

---

# Database Models

## User

```typescript
id
name
email
passwordHash
role
createdAt
```

---

## Participant

```typescript
userId

championTeamId
championLocked
championSelectedAt

totalPoints
championBonusPoints

exactScoresCount
correctOutcomesCount

rankingPosition

status
```

---

## Team

```typescript
id
name
code
flagUrl
```

---

## Match

```typescript
id

homeTeamId
awayTeamId

kickoffUtc
kickoffRomania

predictionDeadlineUtc
predictionDeadlineRomania

venue
city
timezone

status

homeScore
awayScore

resultSource

lastSyncAt
syncError
```

### Result Source

```text
API
MANUAL
```

---

## Prediction

```typescript
id

participantId
matchId

predictedHomeScore
predictedAwayScore

createdAt
updatedAt

status

pointsAwarded
```

### Prediction Status

```text
OPEN
LOCKED
CALCULATED
```

---

## Contest

```typescript
id

name

startDate
endDate

registrationDeadline

registrationStatus

rules

defaultTimezone

officialChampionTeamId
```

---

# Cron Jobs

## Match Synchronization

Runs every 15 minutes.

Responsibilities:

* Fetch new matches
* Update kickoff times
* Update statuses
* Import final scores
* Update synchronization logs

---

## Ranking Recalculation

Triggered when:

* Match result changes
* Match finishes
* Champion is validated
* Manual result correction occurs

---

# Recommended Tech Stack

## Frontend

* Next.js 15
* TypeScript
* TailwindCSS
* Shadcn UI

## Backend

* Next.js Route Handlers
* Server Actions

## Database

* PostgreSQL

## ORM

* Prisma

## Authentication

* Better Auth

## Scheduling

* Vercel Cron

## Timezone Handling

* date-fns-tz

## Hosting

* Vercel

---

# Non-Functional Requirements

* Mobile-first responsive UI
* Fast prediction entry
* Automatic synchronization
* Automatic ranking updates
* Timezone-safe implementation
* Transparent scoring
* Minimal administrator maintenance
* Strong type safety
* Clean architecture
* Server-side validation of all business rules

---

# Expected User Flow

1. Administrator creates and configures contest.
2. Administrator sets registration deadline.
3. Participants register before deadline.
4. Registration closes automatically.
5. System imports teams from API.
6. User logs in for first time.
7. User selects predicted champion.
8. Champion selection becomes permanently locked.
9. System imports matches automatically.
10. User submits predictions.
11. Predictions lock automatically one hour before kickoff.
12. System synchronizes match results.
13. Points are calculated automatically.
14. Rankings update automatically.
15. Top 3 updates automatically.
16. Tournament winner is validated.
17. Correct champion predictions receive +10 points.
18. Final rankings are generated automatically.

---

# Development Notes

Focus heavily on:

* Correct timezone handling
* Automatic recalculation logic
* Reliable API synchronization
* Clean Prisma schema design
* Mobile usability
* Transparent scoring explanations

The application should feel simple for users but robust internally, requiring minimal manual intervention from administrators.
