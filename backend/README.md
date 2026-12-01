# Raithanna Agricultural Platform - Spring Boot Backend

Production-ready, enterprise-grade Spring Boot 3.3.5 backend built with Java 17, Spring Data JPA, Hibernate, Spring Security, JWT & OTP Authentication, and MySQL 8.0 database for the Raithanna Agri Platform.

---

## 1. Technology Stack

- **Language & Runtime:** Java 17 LTS
- **Framework:** Spring Boot 3.3.5
- **Web & REST:** Spring Web (MVC, RESTful APIs, CORS)
- **Data & ORM:** Spring Data JPA, Hibernate ORM 6.5
- **Security:** Spring Security 6 (Stateless, SessionCreationPolicy.STATELESS, Custom OncePerRequestFilter)
- **Authentication:** 
  - JWT Token Authentication (HMAC-SHA256, JJWT 0.12.6)
  - OTP Authentication (Phone-based verification)
- **Validation:** Spring Boot Starter Validation (Jakarta Validation)
- **Database:** MySQL 8.0+
- **Build Tool:** Maven 3.9.9 (Maven Wrapper `mvnw` included)

---

## 2. Architecture & Package Structure

Clean 4-tier layered architecture:
```
Controller  ──►  Service  ──►  Repository  ──►  MySQL (Hibernate ORM)
```

### Directory Structure:
```
backend/
├── .mvn/
│   └── wrapper/             # Maven 3.9.9 wrapper
├── docs/
│   ├── database/
│   │   └── raithanna_schema.sql                       # MySQL 8.0 Schema DDL
│   ├── integration/
│   │   └── axios-api-service.js                      # Axios Integration Client
│   └── postman/
│       └── Raithanna_Backend_API.postman_collection.json # Complete Postman Collection
├── src/
│   └── main/
│       ├── java/
│       │   └── com/raithanna/
│       │       ├── config/
│       │       │   ├── DataInitializer.java          # Automatic seed data runner
│       │       │   └── WebConfig.java                # Global CORS & MVC config
│       │       ├── controller/
│       │       │   ├── AdminController.java
│       │       │   ├── AgentController.java
│       │       │   ├── AuthController.java
│       │       │   ├── BusinessListingController.java
│       │       │   ├── BuyerOrderController.java
│       │       │   ├── CropDiseaseController.java
│       │       │   ├── DailyUpdateController.java
│       │       │   ├── FrontendBridgeController.java
│       │       │   ├── LandTenancyController.java
│       │       │   ├── NotificationMessageController.java
│       │       │   ├── SoilTestingController.java
│       │       │   ├── UserController.java
│       │       │   └── VendorServiceController.java
│       │       ├── dto/
│       │       │   ├── AdminDashboardStats.java
│       │       │   ├── ApiResponse.java
│       │       │   ├── AuthResponse.java
│       │       │   ├── LoginRequest.java
│       │       │   ├── OtpRequest.java
│       │       │   └── RegisterRequest.java
│       │       ├── entity/
│       │       │   ├── AdminSetting.java
│       │       │   ├── AgentApplication.java
│       │       │   ├── AgentRequest.java
│       │       │   ├── BusinessListing.java
│       │       │   ├── BuyerOrder.java
│       │       │   ├── ChatMessage.java
│       │       │   ├── CropDiseaseReport.java
│       │       │   ├── CropDiseaseRequest.java
│       │       │   ├── DailyUpdate.java
│       │       │   ├── FarmerCropNeed.java
│       │       │   ├── LandListing.java
│       │       │   ├── LeaseApplication.java
│       │       │   ├── MachineryRequest.java
│       │       │   ├── Notification.java
│       │       │   ├── SoilTestReport.java
│       │       │   ├── SoilTestRequest.java
│       │       │   ├── User.java
│       │       │   └── VendorService.java
│       │       ├── exception/
│       │       │   ├── BadRequestException.java
│       │       │   ├── DuplicateResourceException.java
│       │       │   ├── ErrorResponse.java
│       │       │   ├── GlobalExceptionHandler.java
│       │       │   └── ResourceNotFoundException.java
│       │       ├── repository/
│       │       │   ├── AdminSettingRepository.java
│       │       │   ├── AgentApplicationRepository.java
│       │       │   ├── AgentRequestRepository.java
│       │       │   ├── BusinessListingRepository.java
│       │       │   ├── BuyerOrderRepository.java
│       │       │   ├── ChatMessageRepository.java
│       │       │   ├── CropDiseaseReportRepository.java
│       │       │   ├── CropDiseaseRequestRepository.java
│       │       │   ├── DailyUpdateRepository.java
│       │       │   ├── FarmerCropNeedRepository.java
│       │       │   ├── LandListingRepository.java
│       │       │   ├── LeaseApplicationRepository.java
│       │       │   ├── MachineryRequestRepository.java
│       │       │   ├── NotificationRepository.java
│       │       │   ├── SoilTestReportRepository.java
│       │       │   ├── SoilTestRequestRepository.java
│       │       │   ├── UserRepository.java
│       │       │   └── VendorServiceRepository.java
│       │       ├── security/
│       │       │   ├── JwtAuthenticationFilter.java
│       │       │   ├── JwtTokenProvider.java
│       │       │   └── SecurityConfig.java
│       │       ├── service/
│       │       │   ├── AdminService.java
│       │       │   ├── AgentService.java
│       │       │   ├── AuthService.java
│       │       │   ├── BusinessListingService.java
│       │       │   ├── BuyerOrderService.java
│       │       │   ├── CropDiseaseService.java
│       │       │   ├── DailyUpdateService.java
│       │       │   ├── LandTenancyService.java
│       │       │   ├── NotificationMessageService.java
│       │       │   ├── SoilTestingService.java
│       │       │   ├── UserService.java
│       │       │   └── VendorServiceService.java
│       │       └── RaithannaBackendApplication.java
│       └── resources/
│           └── application.properties
├── mvnw
├── mvnw.cmd
└── pom.xml
```

---

## 3. Database Setup (MySQL 8.0)

1. Ensure MySQL Server 8.0 is running on port `3306`.
2. Connect to MySQL and create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS raithanna_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Database credentials configured in `src/main/resources/application.properties`:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/raithanna_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   spring.datasource.username=root
   spring.datasource.password=root
   spring.jpa.hibernate.ddl-auto=update
   ```
   *(You can override credentials via environment variables: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`)*
4. All 18 database tables are automatically generated by Hibernate and pre-seeded on startup via `DataInitializer.java`!
   Alternatively, the raw DDL schema is provided at: `docs/database/raithanna_schema.sql`.

---

## 4. How to Run the Backend

### Admin login configuration

The admin email defaults to `admin@gmail.com`. Set `ADMIN_PASSWORD` in the backend process environment before starting the server; passwords are not stored in the repository. Set `ADMIN_COOKIE_SECURE=true` when serving the backend over HTTPS.

On Windows PowerShell, from the `backend/` directory:
```powershell
$env:ADMIN_PASSWORD = "<set the test password locally>"
$env:ADMIN_EMAIL = "admin@gmail.com"
mvnw.cmd spring-boot:run
```

### Option A: Using Maven Wrapper
Open terminal inside `backend/` directory:
```bash
./mvnw spring-boot:run
```
*(On Windows CMD/PowerShell: `mvnw.cmd spring-boot:run`)*

### Option B: Using Pre-built Standalone JAR
```bash
java -jar target/raithanna-backend-0.0.1-SNAPSHOT.jar
```

The application will start on port `8080`: `http://localhost:8080`

---

## 5. How to Run the Existing Frontend

Without modifying ANY file in the frontend folder:
```bash
cd frontend
npm install
npm run dev
```
The frontend will start on `http://localhost:5173`.

---

## 6. Complete REST API Documentation

### 6.1 Authentication (`/api/auth`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/otp` | Request OTP for mobile login/registration |
| `POST` | `/api/auth/login` | Login with mobile and OTP (issues JWT token) |
| `POST` | `/api/auth/register` | Register new user with role and profile |

#### Request / Response Examples:
- **POST `/api/auth/otp`**
  ```json
  // Request
  { "mobile": "9876543210" }

  // Response (200 OK)
  {
    "success": true,
    "message": "OTP sent successfully",
    "data": { "otp": "123456", "mobile": "9876543210" }
  }
  ```
- **POST `/api/auth/login`**
  ```json
  // Request
  { "mobile": "9876543210", "otp": "123456", "role": "Admin" }

  // Response (200 OK)
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiJ9...",
      "tokenType": "Bearer",
      "id": 1,
      "mobile": "9876543210",
      "fullName": "Platform Administrator",
      "role": "Admin",
      "status": "Active"
    }
  }
  ```

---

### 6.2 Users & Profiles (`/api/users`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users` | List all registered users |
| `GET` | `/api/users/{id}` | Get user by ID |
| `GET` | `/api/users/mobile/{mobile}` | Get user by mobile number |
| `PUT` | `/api/users/profile?mobile={mobile}` | Update profile photo, address, location |
| `PATCH`| `/api/users/{id}/status` | Admin updates status (`Active`, `Suspended`, `Banned`) |
| `PATCH`| `/api/users/{id}/vendor-status` | Admin updates vendor approval (`Active`, `Rejected`, `Blocked`) |

---

### 6.3 Land Listings & Fair Tenancy (`/api/land-listings`, `/api/lease-applications`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/land-listings` | Get all farmland listings |
| `GET` | `/api/land-listings/available` | Get only available farmland listings |
| `GET` | `/api/land-listings/owner/{ownerId}` | Get lands listed by specific owner |
| `GET` | `/api/land-listings/{id}` | Get farmland details |
| `POST` | `/api/land-listings` | Landlord creates new farmland lease listing |
| `PUT` | `/api/land-listings/{id}` | Update farmland listing |
| `DELETE`| `/api/land-listings/{id}` | Delete farmland listing |
| `GET` | `/api/lease-applications/tenant/{phone}`| Get tenant's submitted applications |
| `POST` | `/api/land-listings/{listingId}/applications`| Tenant submits lease application |
| `PUT` | `/api/lease-applications/{id}/negotiate` | Landlord submits counter-rent negotiation |
| `PUT` | `/api/lease-applications/{id}/accept` | Accept application & generate Fair Tenancy Agreement |

#### Request Example (Create Land Listing):
```json
{
  "ownerId": "usr-3",
  "ownerName": "Venkat Rao",
  "ownerPhone": "9848022338",
  "landName": "Krishna Delta Prime Farmland",
  "area": 5.0,
  "unit": "Acres",
  "state": "Andhra Pradesh",
  "district": "Krishna",
  "mandal": "Gudivada",
  "village": "Mandavalli",
  "location": "Krishna, Gudivada, Mandavalli",
  "soilType": "Black Cotton Soil",
  "waterSource": "Canal & Borewell",
  "expectedRent": 35000.0,
  "leaseDuration": "2 Years",
  "paymentFrequency": "Bi-annual",
  "available": true
}
```

---

### 6.4 Business Listings (`/api/business-listings`)
*Handles Crops, Value Addition, Inventory, Storage Facilities, and Farmer Projects.*
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/business-listings?type=crops` | List items by type (`crops`, `inventory`, `valueAddition`, `storageFacilities`, `projects`) |
| `GET` | `/api/business-listings/{id}` | Get listing by ID |
| `POST` | `/api/business-listings?type={type}` | Farmer creates business listing |
| `POST` | `/api/business-listings/batch?type={type}` | Bulk create business listings |
| `PUT` | `/api/business-listings/{id}?type={type}` | Update business listing |
| `DELETE`| `/api/business-listings/{id}?type={type}` | Delete business listing |

---

### 6.5 Soil Testing (`/api/soil-tests`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/soil-tests/requests` | List farmer soil testing requests |
| `POST` | `/api/soil-tests/requests` | Farmer requests a soil test |
| `PUT` | `/api/soil-tests/requests/{id}/accept` | Testing laboratory / vendor accepts request |
| `GET` | `/api/soil-tests/reports` | Get all published soil test reports |
| `POST` | `/api/soil-tests/reports` | Soil tester publishes lab report & NPK recommendations |

---

### 6.6 Crop Disease & Diagnosis (`/api/crop-diseases`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/crop-diseases/requests` | Get all farmer crop disease incident requests |
| `GET` | `/api/crop-diseases/requests/farmer/{key}` | Get disease requests for specific farmer |
| `POST` | `/api/crop-diseases/requests` | Farmer uploads crop disease photo & symptoms |
| `GET` | `/api/crop-diseases/reports` | Get expert diagnoses and pesticide recommendations |
| `POST` | `/api/crop-diseases/reports` | Agri Expert submits diagnosis, dosage & preventive steps |

---

### 6.7 Daily Updates & Market Prices (`/api/daily-updates`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/daily-updates` | Get daily weather alerts, advisories & mandi prices |
| `POST` | `/api/daily-updates` | Agri Expert posts daily update with crop price changes |
| `DELETE`| `/api/daily-updates/{id}` | Delete daily update |

---

### 6.8 Vendor Services & Machinery (`/api/vendor-services`)
*Supports Machinery, Fencing, Irrigation, Labour, Finance/Insurance, Storage, Training, Seeds.*
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/vendor-services` | Get vendor services (filterable by `?type=MACHINERY`, etc.) |
| `POST` | `/api/vendor-services` | Vendor publishes service offering |
| `POST` | `/api/vendor-services/bulk?type={type}` | Bulk update vendor services |
| `DELETE`| `/api/vendor-services/{id}` | Remove vendor service |
| `GET` | `/api/vendor-services/machinery-requests`| Get machinery rental requests from farmers |
| `POST` | `/api/vendor-services/machinery-requests`| Farmer requests tractor/harvester/rotavator |
| `PATCH`| `/api/vendor-services/machinery-requests/{id}/status`| Vendor confirms machinery booking |

---

### 6.9 Agent Operations & Matching (`/api/agent`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/agent/requests` | List field coordinator agent requests |
| `POST` | `/api/agent/requests` | Create agent request |
| `PATCH`| `/api/agent/requests/{id}/status` | Update agent request status |
| `PUT` | `/api/agent/requests/{id}/progress` | Update milestone progress (soil testing, seeds, etc.) |
| `GET` | `/api/agent/farmer-crop-needs` | Get farmer seasonal crop needs |
| `POST` | `/api/agent/farmer-crop-needs` | Farmer submits seasonal crop inputs checklist |
| `GET` | `/api/agent/applications` | Get agent candidate applications |
| `POST` | `/api/agent/applications` | Candidate applies to become village agent |
| `PATCH`| `/api/agent/applications/{id}/status` | Admin approves/rejects agent application |

---

### 6.10 Buyer Orders (`/api/buyer-orders`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/buyer-orders` | Get all produce purchase orders |
| `GET` | `/api/buyer-orders/buyer/{phone}` | Get orders placed by specific buyer |
| `POST` | `/api/buyer-orders` | Buyer places purchase order for listed crop produce |
| `PATCH`| `/api/buyer-orders/{id}/status` | Update order delivery status |

---

### 6.11 Admin Panel (`/api/admin`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/dashboard` | Aggregated metrics, user breakdowns, active counts |
| `GET` | `/api/admin/settings` | Get all admin system settings |
| `POST` | `/api/admin/settings` | Save system setting key-value pair |

---

### 6.12 Notifications & Messages (`/api/notifications`, `/api/messages`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/notifications` | Get system notifications |
| `POST` | `/api/notifications` | Send notification |
| `PUT` | `/api/notifications/{id}/read` | Mark notification as read |
| `GET` | `/api/messages/{userId}` | Get chat conversation history |
| `POST` | `/api/messages` | Send chat message |

---

### 6.13 Platform Bridge API (`/api/bridge`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/bridge/snapshot` | Returns a complete unified snapshot of all platform entities from MySQL |
| `POST` | `/api/bridge/sync` | Ingests and persists state directly to MySQL |
| `GET` | `/api/bridge/script.js` | Serves real-time bridge client script for seamless browser integration |

---

## 7. Postman Collection Testing

A pre-configured Postman collection is ready to use:
- File location: `backend/docs/postman/Raithanna_Backend_API.postman_collection.json`
- In Postman: Click **Import** -> Select `Raithanna_Backend_API.postman_collection.json`.
- Set Collection Variable `baseUrl` to `http://localhost:8080/api`.
- Run all requests or execute the collection runner to test all endpoints!

---

## 8. Frontend Integration Guide (using Axios)

As requested, the complete Axios API service module is available at:
`backend/docs/integration/axios-api-service.js`

Features:
- Configures base URL: `http://localhost:8080/api`
- Automatically includes JWT Bearer tokens from `localStorage`
- Sets `withCredentials: true` for full CORS compatibility
- Maps 1-to-1 with every frontend screen, form, table, filter, and action.
