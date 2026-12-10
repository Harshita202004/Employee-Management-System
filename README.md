# PeopleDesk Employee Management System

PeopleDesk is a beginner-friendly employee management application. It combines a Spring Boot REST API and MySQL database with a responsive dashboard built using plain HTML, CSS, and JavaScript.

## Project overview

The dashboard lets a user manage employee records, search and filter the list, and see live counts for employees, departments, and combined salaries. Spring Boot serves both the dashboard and the API from the same application, so the browser uses same-origin requests without a separate frontend server.

## Technologies

- Java (the project compiles for Java 17 and runs on newer Java versions)
- Spring Boot 3.4.5
- Spring Web and REST APIs
- Spring Data JPA and Hibernate
- MySQL
- HTML5, CSS3, and vanilla JavaScript
- Fetch API
- Maven Wrapper

## Features

- Add employees with name, email, department, and salary
- View all employees and open an employee by ID
- Update employee details
- Delete employees after confirmation
- Search by employee name, email, or department
- Filter the list by department
- Dashboard statistics calculated from employee data returned by the API
- Responsive desktop, tablet, and mobile layouts
- Friendly loading, empty, validation, and error states

## Project structure

```text
Employee Management/
├── .mvn/wrapper/                 # Maven Wrapper files
├── src/main/java/com/example/employeemanagement/
│   ├── EmployeeManagementApplication.java
│   ├── controller/               # REST endpoints
│   ├── entity/                   # Employee JPA entity
│   ├── exception/                # API errors and exception handling
│   ├── repository/               # Spring Data JPA repository
│   └── service/                  # Employee business operations
├── src/main/resources/
│   ├── application.properties    # MySQL and JPA configuration
│   └── static/
│       ├── index.html             # Dashboard markup
│       ├── styles.css             # Responsive dashboard styles
│       └── app.js                 # UI behavior and Fetch API calls
├── .env.example                  # Safe template for local DB settings
├── .env                          # Local DB credentials; ignored by Git
├── mvnw
├── mvnw.cmd
└── pom.xml
```

## Backend architecture

Requests follow this path:

```text
Browser → EmployeeController → EmployeeService → EmployeeRepository → MySQL
```

- **Controller** maps HTTP requests to the `/api/employees` endpoints.
- **Service** contains the employee operations and checks for duplicate email addresses.
- **Repository** uses Spring Data JPA to read and write employee records.
- **MySQL** stores records in the `employee_records` table. Hibernate creates or updates this table when the app starts.
- **Exception handler** returns useful JSON errors for invalid input, missing employees, and data conflicts.

## MySQL configuration

MySQL Server must be installed and running locally (or reachable using your configured database URL). The application reads these settings from the existing `.env` file at the project root:

```properties
DB_URL=jdbc:mysql://localhost:3306/employee_management?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=your_mysql_username
DB_PASSWORD=your_mysql_password
```

The database URL asks MySQL Connector/J to create `employee_management` if it does not exist. The configured MySQL account must have permission to create the database and tables. Keep `.env` private; it is excluded by `.gitignore`. Never put real credentials in `.env.example` or commit them. If `.env` is missing, copy `.env.example` to `.env` and enter your own local connection details.

The same values can be supplied as operating-system environment variables. `DB_URL` is optional when using the default local URL.

## Install and run

1. Install a JDK (Java 17 or newer) and MySQL Server.
2. Start the MySQL service.
3. Check the local `.env` file and set the MySQL username and password for your installation.
4. Open PowerShell in the project root and run:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

   On first run, Maven Wrapper may download Maven and project dependencies.

5. Open the dashboard at [http://localhost:8080](http://localhost:8080).

Spring Boot serves `src/main/resources/static/index.html` as the home page. The API and frontend use the same host and port.

## REST API endpoints

| Method | Endpoint | Description | Success response |
| --- | --- | --- | --- |
| `POST` | `/api/employees` | Add an employee | `201 Created` with saved employee and generated ID |
| `GET` | `/api/employees` | Get all employees | `200 OK` with an array |
| `GET` | `/api/employees/{id}` | Get one employee | `200 OK` with an employee |
| `PUT` | `/api/employees/{id}` | Replace the employee’s details | `200 OK` with the updated employee |
| `DELETE` | `/api/employees/{id}` | Delete an employee | `204 No Content` |

Requests with invalid fields return `400 Bad Request`. Unknown IDs return `404 Not Found`, and duplicate email or conflicting data returns `409 Conflict`. Error responses contain a JSON `error` message.

## Test the API with Postman

Start the application first. In Postman, use `http://localhost:8080` as the base URL. For POST and PUT, select **Body → raw → JSON** and set `Content-Type: application/json`.

### Add an employee

```http
POST http://localhost:8080/api/employees
```

```json
{
  "name": "Asha Patel",
  "email": "asha.patel@example.com",
  "department": "Engineering",
  "salary": 75000.00
}
```

The response has status `201 Created` and includes the employee’s generated `id`.

### Get employees

```http
GET http://localhost:8080/api/employees
GET http://localhost:8080/api/employees/1
```

Replace `1` with the ID returned when you create an employee.

### Update an employee

```http
PUT http://localhost:8080/api/employees/1
```

Send all employee fields in the JSON body:

```json
{
  "name": "Asha Patel",
  "email": "asha.patel@example.com",
  "department": "Platform Engineering",
  "salary": 82000.00
}
```

### Delete an employee

```http
DELETE http://localhost:8080/api/employees/1
```

## Frontend and backend integration

The dashboard JavaScript calls the existing REST API with the browser Fetch API. It loads employee records from `GET /api/employees`; the statistics, department options, and filtered list are calculated from that response. Add, edit, and delete actions use the corresponding POST, PUT, and DELETE endpoints, then reload the list so the dashboard reflects the saved database state. The frontend does not contain sample employee records or database credentials.
