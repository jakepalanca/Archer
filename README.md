[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/VGt6djVY)
# Archer

##  Overview

This repository represents the culminating project for CSCI 4300 – Web Programming at UGA.  
Our team collaboratively designed, developed, and deployed this full-stack web application using React + Next.js, Node.js and MongoDB. 

---

## Our Team - Group_Name_Here 

| Member Name      | GitHub Username      | Role          |
|------------------|----------------------|---------------|
|Colton Karaffa|coltonk1| Project Leader  |
|Grant Moore|jgrantmoore| Project Manager   |
|Jake Palanca|jakepalanca| Communication Leader    |
|Min Gamalathge|mgamalathge| GitHub Captain |

---

## Project Features (Example)

- Authentication & Authorization (login/sign-up, protected routes)  
- Middleware or Route Protection for authenticated users  
- CRUD operations using MongoDB, Mongoose, etc.
- Responsive UI & dynamic navigation bar
- Ability to place bets on bus capacity
- Ability to save favorite places and recently visited places

---

## Repository Structure

```
/app → Next.js Project
/app/app → App Router pages (frontend & API routes)
/app/components → list components
/app/models → Mongoose schemas / MongoDB models
/app/public → Static assets (images etc.)
/app/config → Setup config (MongoDB)
/app/lib → Helper functions
/design → mockups.md 
/status → WEEKLY_STATUS.md
```

---

## Tech Stack

| Layer             | Technology                                   |
|-------------------|----------------------------------------------|
| Frontend          | React + Next.js (App Router)                 |
| Backend           | Next.js API Routes / Node.js                 |
| Database          | MongoDB + Mongoose                           |
| Styling           | Tailwind CSS & Custom CSS Modules      |
| Authentication    | NextAuth.js                                  |

---

## Run the development server

Make sure you are in the first app folder
```
cd app
```

Install libraries
```
npm install
```

Setup .env
```
MONGODB_URI=mongodb+srv://...
NEXTAUTH_SECRET="some_random_secret"
```

Run the project
```
npm run dev
```

The project should now be running at:
    http://localhost:3000

## API Endpoints (Examples – update as you build)

| Method      | Endpoint             | Description            |
| ----------- | -------------------- | ---------------------- |
| GET         | /api/bets           | Get all bets      |
| POST        | /api/bets           | Create a new bet tied to the user currently logged in      |
| GET         | /api/bets/[id]      | Get bet by ID         |
| POST         | /api/busses     | ????????        |
| GET         | /api/busses     | Get all bus information       |
| GET         | /api/places  | Get all places    |
| POST         | /api/places     | Create a place         |
| GET         | /api/places/[id]      | Get place by ID         |
| PUT         | /api/places/[id]      | Update place information by ID         |
| DELETE         | /api/places/[id]      | Delete place by ID         |
| POST         | /api/register      | Create new user     |
| GET         | /api/routes     | Get all info about bus routes     |
| GET         | /api/tokens     | Get number of tokens for user currently signed-in       |


## Database Models (example)
User
| Field    | Type   | Description      |
| -------- | ------ | ---------------  |
| userID   | String | Random UUID      |
| username | String | Full name        |
| email    | String | Unique email     |
| password | String | Hashed password  |
| trips    | Array  | past trips taken |
| past_bets| Array  | previous bets placed  |
| token_balance | Number | Number of tokens user has |

Place
| Field    | Type   | Description      |
| -------- | ------ | ---------------  |
| name   | String | Location name     |
| streetName   | String | Address - Street name     |
| streetNumber   | Number | Address - Street number     |
| roomNumber   | Number | Address - Room number     |
| city   | String | Address - City name     |
| state   | String | Address - State name     |
| postalCode   | String | Address - Postal code     |
| country   | String | Address - Country name     |
| description   | String | Description of location     |
| hours   | Date | Hours place is open     |

Bet
| Field    | Type   | Description      |
| -------- | ------ | ---------------  |
| betID   | String | Random UUID      |
| guess   | String | What the user guessed for the bet     |
| wagerAmount   | Number | How many tokens the user wagered    |
| winningBet   | Boolean | Was the bet a winning bet?     |
| betCategory   | String | What was the user betting on?     |

## Client Routes (example)
| Route         | Description       |
| ------------- | ----------------- |
| `/`           | Homepage          |
| `/login`      | User login        |
| `/history`  | User trip history    |
| `/bets`      | Betting dashboard    |
| `/map` | Map screen/bus routes |
| `/settings` | User account settings |

## Future Improvements
- It would be great to see additional betting categories.

## Acknowledgements
- kudos to ....
