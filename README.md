# 🚀 AI Task Automation System

> **Smart task assignment powered by AI, skill intelligence, and workload balancing**

An intelligent **full-stack task management platform** that automatically assigns tasks to the most suitable team member using **Hybrid AI Scoring**, **Skill Matching**, and **Workload Optimization**.

Built with **☕ Spring Boot**, **⚛️ React (Vite)**, **🐘 PostgreSQL**, and **🤖 OpenAI Integration**.

---

## ✨ Features

### 🔐 Authentication & Authorization

* Secure **Signup / Login**
* 🔒 Password encryption with **BCrypt**
* 👥 Role-based access control

**TEAM_LEAD**

* ✅ Create tasks
* 📋 View all tasks
* 🧠 Trigger AI-powered assignment
* 📊 Monitor team workload
* ⚙️ Manage team operations

**TEAM_MEMBER**

* 👀 View assigned tasks
* 📈 Track workload
* 📝 Access task details

---

## 🤖 AI-Powered Assignment Engine

Your system intelligently evaluates:

✅ Required skills
✅ Team member expertise
✅ Current workload
✅ AI ranking (OpenAI)
✅ Rule-based scoring
✅ Confidence scoring
✅ Fallback assignment logic
✅ Cached recommendations for speed ⚡

### Example Decision Flow

```text id="pxxup3"
Task: Build Backend API
Skills Needed: spring backend

AI Evaluation:
✔ Alice → Strong Match
✔ Mike → Partial Match (High Load)
✔ Rahul → Weak Match

Final Assignment → Alice 🎯
Confidence → 92%
```

---

## 🏗️ Tech Stack

| Layer          | Technology               |
| -------------- | ------------------------ |
| 🎨 Frontend    | React + Vite + JSX       |
| ⚙️ Backend     | Spring Boot + Java 21    |
| 🔒 Security    | Spring Security + BCrypt |
| 🗄️ Database   | PostgreSQL / H2          |
| 🔄 ORM         | Hibernate + JPA          |
| 🤖 AI          | OpenAI API               |
| 🧰 Build Tools | Maven + npm              |

---

## 🧠 System Architecture

```text id="jlwm30"
⚛️ React Frontend
       ↓
🌐 REST API Layer
       ↓
⚙️ Task Service
       ↓
🧠 AI Assignment Engine
       ↓
📊 Rule Engine + OpenAI Ranking
       ↓
🗄️ PostgreSQL Database
```

---

## 📂 Project Structure

```text id="4p1rmh"
backend/
 ├── controller/
 ├── service/
 ├── repository/
 ├── model/
 ├── dto/
 ├── config/
 └── exception/

frontend/
 ├── src/
 │   ├── api/
 │   ├── components/
 │   ├── App.jsx
 │   └── main.jsx
```

---

## 🔌 API Endpoints

### 🔐 Authentication

```http id="gx6dy4"
POST /auth/signup
POST /auth/login
```

### 📌 Tasks

```http id="p0hbxe"
GET  /api/tasks
POST /api/tasks
```

### Example Request

```json id="3s1h8s"
{
  "title": "Backend API",
  "description": "Build REST endpoints",
  "priority": 5,
  "requiredSkills": "spring backend"
}
```

### Example Response

```json id="q9ot2t"
{
  "id": 1,
  "title": "Backend API",
  "assignedUser": "alice",
  "confidence": 92,
  "reason": "Hybrid AI + rule-based scoring"
}
```

---

## ⚡ Quick Start

### Backend ☕

```bash id="hcb4j8"
mvn clean install
mvn spring-boot:run
```

Runs at:

```text id="qqhl8k"
http://localhost:8080
```

---

### Frontend ⚛️

```bash id="kbb0dm"
npm install
npm run dev
```

Runs at:

```text id="uh63jt"
http://localhost:5173
```

---

## 🔐 Environment Variables

Create `.env`:

```env id="db9tb9"
OPENAI_API_KEY=your_key_here
DB_URL=your_database_url
DB_USERNAME=your_username
DB_PASSWORD=your_password
```

Spring config:

```properties id="h4r3zv"
openai.api-key=${OPENAI_API_KEY}
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
```

---

## 🌟 Why This Project Stands Out

This isn’t just CRUD.

This project demonstrates:

✅ Full-stack architecture
✅ AI integration
✅ Secure authentication
✅ Role-based authorization
✅ Smart assignment logic
✅ Backend system design
✅ Production-ready patterns
✅ Frontend + backend communication
✅ Real-world engineering concepts

---

## 🚀 Future Enhancements

* 🔑 JWT Authentication
* 📈 Analytics Dashboard
* 📌 Task Status Tracking
* 🔔 Notifications
* 👥 Team Performance Insights
* 🐳 Docker Deployment
* ⚙️ CI/CD Pipeline
* 🌙 Dark Mode UI

---

## 💡 Project Vision

> **Work smarter, assign better, automate intelligently.**

AI Task Automation System helps teams **reduce manual assignment effort**, **improve efficiency**, and **match the right work to the right person** — automatically 🎯

---

## 📜 License

MIT License
