# Auth API (NestJS + MongoDB)

## API Endpoints
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me` (JWT required)
- `POST /api/auth/logout` (JWT required)

## Auth Request Examples
### Signup
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Normal User",
    "email": "user@example.com",
    "password": "userpassword123",
    "role": "basic"
  }'
```

### Signup with Google
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "googleIdToken": "<GOOGLE_ID_TOKEN>"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "userpassword123"
  }'
```

### Login with Google
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "googleIdToken": "<GOOGLE_ID_TOKEN>"
  }'
```

### Get Current User (me)
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

Response:
```json
{
  "user": {
    "id": "<USER_ID>",
    "fullName": "John Doe",
    "email": "john@example.com",
    "isEmailVerified": true,
    "role": "basic"
  }
}
```

### Logout
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

Response:
```json
{
  "message": "Logged out successfully"
}
```

Note: Logout invalidates the current JWT token by incrementing the user's `tokenVersion`. Subsequent requests with the old token will be rejected with a 401 Unauthorized error.
