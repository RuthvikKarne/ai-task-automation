# 🚀 AI Task Automation System | Smart AI-Powered Task Management Platform

> **An intelligent full-stack task automation platform built with Spring Boot, React, PostgreSQL, and OpenAI that automatically assigns tasks to the right team member based on skills, workload, and AI-driven decision-making.**

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-Backend-brightgreen)
![React](https://img.shields.io/badge/React-Frontend-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue)
![OpenAI](https://img.shields.io/badge/OpenAI-AI-black)
![License](https://img.shields.io/badge/License-MIT-green)

## 📌 Overview

**AI Task Automation System** is a modern **AI-powered task management application** designed to automate task assignment inside teams using **machine intelligence, skill matching, and workload balancing**.

Instead of manually deciding **who should work on what**, this system intelligently evaluates:

✅ Team member skills
✅ Current workload distribution
✅ Task requirements
✅ AI-generated ranking
✅ Rule-based scoring logic
✅ Assignment confidence score

…and automatically assigns the task to the **best available team member**.

This project demonstrates **full-stack development, AI integration, backend architecture, secure authentication, and real-world business automation**.

---

## ✨ Key Features

### 🤖 AI-Powered Smart Assignment

* Intelligent task allocation using **OpenAI**
* Hybrid scoring engine (**AI + rule-based matching**)
* Skill-based team member matching
* Workload-aware assignment logic
* Assignment confidence scoring
* Assignment reasoning and explainability
* Fast cached recommendations for repeated task types

### 🔐 Secure Authentication & Authorization

* Secure signup and login system
* Password hashing with **BCrypt**
* Role-based access control (**RBAC**)
* Separate access for **TEAM_LEAD** and **TEAM_MEMBER**
* Secure backend architecture using **Spring Security**

### 👥 Role-Based Access

#### TEAM_LEAD

* Create tasks
* View all tasks
* Manage assignments
* Monitor team workload
* Manage task operations

#### TEAM_MEMBER

* View assigned tasks
* Track current workload
* Access task details

### ⚡ Full Stack Architecture

* Responsive frontend built with **React + Vite**
* RESTful backend using **Spring Boot**
* Persistent storage with **PostgreSQL**
* ORM using **Hibernate / JPA**
* Clean layered architecture (**Controller → Service → Repository → Database**)

### 🧠 Intelligent Decision Engine

The assignment engine evaluates:

* Technical skill compatibility
* Current number of active tasks
* Workload penalty scoring
* AI ranking score
* Confidence score generation
* Best-fit assignment reasoning

---

## 🏗️ Tech Stack

### Backend

* **Java 21**
* **Spring Boot**
* **Spring Security**
* **Spring Data JPA**
* **Hibernate ORM**
* **REST API**
* **BCrypt Password Encryption**
* **Validation**
* **Global Exception Handling**
* **Logging**

### Frontend

* **React**
* **Vite**
* **JSX**
* **Fetch API**
* **Responsive UI Components**

### Database

* **PostgreSQL**
* **H2 Database (Development)**

### AI Integration

* **OpenAI API**
* AI-assisted ranking logic
* Hybrid assignment scoring

---

## 🧠 How It Works

### Step 1 — Create Task

A team lead creates a task:

```json id="7rzt1n"
{
  "title": "Build Backend API",
  "description": "Develop secure REST endpoints",
  "priority": 5,
  "requiredSkills": "java spring backend"
}
```

### Step 2 — AI Evaluation

System evaluates:

✔ Skill match score
✔ Current workload
✔ AI ranking score
✔ Hybrid confidence score

### Step 3 — Smart Assignment

Example result:

```json id="d6r81d"
{
  "id": 1,
  "title": "Build Backend API",
  "assignedUser": "alice",
  "confidence": 92,
  "reason": "Hybrid AI + rule-based scoring"
}
```

The task is assigned automatically to the **best available candidate** 🎯

---

## 📂 Project Structure

```text id="w1u0lr"
AI-Task-Automation-System/
│
├── backend/
│   ├── controller/
│   ├── service/
│   ├── repository/
│   ├── model/
│   ├── dto/
│   ├── config/
│   └── exception/
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── main.jsx
│
└── README.md
```

---

## 🔌 API Endpoints

### Authentication API

```http id="1l5e7j"
POST /auth/signup
POST /auth/login
```

### Task API

```http id="v8bgx8"
GET  /api/tasks
POST /api/tasks
```

---

## ⚙️ Installation

### Backend Setup

```bash id="fjl4sq"
mvn clean install
mvn spring-boot:run
```

Runs on:

```text id="jlwm0u"
http://localhost:8080
```

---

### Frontend Setup

```bash id="9t5w4r"
npm install
npm run dev
```

Runs on:

```text id="rv3jny"
http://localhost:5173
```

---

## 🔐 Environment Variables

Create a `.env` file:

```env id="kz6bg2"
OPENAI_API_KEY=your_api_key
DB_URL=your_database_url
DB_USERNAME=your_database_username
DB_PASSWORD=your_database_password
```

Spring configuration:

```properties id="wy3r5m"
openai.api-key=${OPENAI_API_KEY}
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
```

---

## 🎯 Why This Project Matters

This project demonstrates practical implementation of:

* **AI task automation**
* **Intelligent task assignment**
* **Spring Boot backend development**
* **React frontend development**
* **Secure authentication**
* **Role-based authorization**
* **PostgreSQL integration**
* **REST API design**
* **Enterprise software architecture**
* **Full-stack engineering**
* **AI-driven business automation**

---

## ⭐ If you like this project

Give it a star and support the repository.
