# Civic Connect Backend API

Complete Node.js/Express backend API for the Civic Connect issue reporting system.

## Features

- **Authentication & Authorization**: JWT-based with bcrypt password hashing
- **Role-Based Access**: Citizen, Authority, Admin roles
- **Issue Management**: Full CRUD with status tracking, priority, assignments
- **Department Management**: Department organization
- **Comments & Communication**: Issue discussion system
- **Notifications**: Real-time notification system
- **Analytics & Reports**: Dashboard stats, trends, reports
- **File Upload**: Image uploads for issues (up to 5 images per issue)
- **Security**: Helmet, CORS, rate limiting, input validation

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (jsonwebtoken)
- **File Upload**: Multer
- **Security**: bcrypt, helmet, CORS, express-rate-limit

## Installation

1. Install dependencies:
```bash
cd backend
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/civic-connect
JWT_SECRET=your-secret-key-here
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
MAX_FILE_SIZE=5242880
```

4. Make sure MongoDB is running on your system

5. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `GET /api/v1/auth/me` - Get current user (Protected)

### Issues
- `GET /api/v1/issues` - Get all issues (Protected, filtered by role)
- `GET /api/v1/issues/:id` - Get single issue (Protected)
- `POST /api/v1/issues` - Create issue (Protected, with image upload)
- `PUT /api/v1/issues/:id` - Update issue (Authority/Admin)
- `PUT /api/v1/issues/:id/status` - Update status (Authority/Admin)
- `PUT /api/v1/issues/:id/assign` - Assign to department (Authority/Admin)
- `PUT /api/v1/issues/:id/priority` - Set priority (Authority/Admin)
- `POST /api/v1/issues/:id/upvote` - Upvote issue (Protected)
- `DELETE /api/v1/issues/:id` - Delete issue (Admin only)

### Departments
- `GET /api/v1/departments` - Get all departments (Public)
- `GET /api/v1/departments/:id` - Get single department (Public)
- `GET /api/v1/departments/:id/issues` - Get department issues (Protected)
- `POST /api/v1/departments` - Create department (Admin only)
- `PUT /api/v1/departments/:id` - Update department (Admin only)
- `DELETE /api/v1/departments/:id` - Delete department (Admin only)

### Comments
- `GET /api/v1/issues/:issueId/comments` - Get issue comments (Protected)
- `POST /api/v1/issues/:issueId/comments` - Add comment (Protected)
- `PUT /api/v1/comments/:id` - Update comment (Protected, owner only)
- `DELETE /api/v1/comments/:id` - Delete comment (Protected, owner/admin)

### Notifications
- `GET /api/v1/notifications` - Get user notifications (Protected)
- `PUT /api/v1/notifications/:id/read` - Mark as read (Protected)
- `PUT /api/v1/notifications/read-all` - Mark all as read (Protected)

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard statistics (Authority/Admin)
- `GET /api/v1/analytics/trends` - Issue trends over time (Authority/Admin)
- `GET /api/v1/analytics/heatmap` - Location heatmap data (Authority/Admin)
- `GET /api/v1/analytics/reports` - Generate reports (Authority/Admin)

### Users
- `GET /api/v1/users` - Get all users (Admin only)
- `GET /api/v1/users/:id` - Get single user (Protected)
- `PUT /api/v1/users/:id` - Update user (Protected, self/admin)
- `PUT /api/v1/users/:id/role` - Update user role (Admin only)
- `DELETE /api/v1/users/:id` - Delete user (Admin only)

## Database Models

### User
- email, password (hashed), name, role, phone, location, department

### Issue
- title, description, category, location, status, priority, images, reportedBy, department, assignedTo, resolvedAt, upvotes

### Department
- name, category, head, email, phone, description

### Comment
- issue, user, content, type (comment/status_update/assignment)

### Notification
- user, issue, title, message, type, isRead

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | development |
| `PORT` | Server port | 5000 |
| `MONGODB_URI` | MongoDB connection string | mongodb://localhost:27017/civic-connect |
| `JWT_SECRET` | JWT secret key | - |
| `JWT_EXPIRE` | JWT expiration time | 7d |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:5173 |
| `MAX_FILE_SIZE` | Max file upload size in bytes | 5242880 (5MB) |

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── issueController.js
│   │   ├── departmentController.js
│   │   ├── commentController.js
│   │   ├── notificationController.js
│   │   ├── analyticsController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   ├── authorize.js         # Role-based authorization
│   │   ├── errorHandler.js      # Global error handler
│   │   └── upload.js            # Multer file upload
│   ├── models/
│   │   ├── User.js
│   │   ├── Issue.js
│   │   ├── Department.js
│   │   ├── Comment.js
│   │   └── Notification.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── issue.routes.js
│   │   ├── department.routes.js
│   │   ├── comment.routes.js
│   │   ├── notification.routes.js
│   │   ├── analytics.routes.js
│   │   ├── user.routes.js
│   │   └── index.js             # Main router
│   ├── utils/
│   │   ├── responseHelper.js    # Standard API responses
│   │   └── notificationService.js
│   └── server.js                # Express app & server
├── uploads/
│   └── issues/                  # Uploaded issue images
├── .env                         # Environment variables
├── .env.example                 # Environment template
├── .gitignore
├── package.json
└── README.md
```

## API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errors": [ ... ]
}
```

## Authentication

Include JWT token in Authorization header:
```
Authorization: Bearer <token>
```

## File Upload

Upload images using `multipart/form-data`:
- Field name: `images`
- Max files: 5
- Allowed types: JPEG, JPG, PNG
- Max size: 5MB per file

## Security Features

- Password hashing with bcrypt (10 rounds)
- JWT token authentication
- Role-based authorization
- CORS protection
- Helmet security headers
- Rate limiting (100 requests per 10 minutes)
- Input validation
- MongoDB injection prevention

## Error Handling

The API includes comprehensive error handling for:
- Validation errors
- Authentication errors
- Authorization errors
- Database errors
- File upload errors
- Server errors

## License

ISC
