# OMR Feature - Quick Start Guide

## Prerequisites

- Docker Desktop running
- Node.js 20+ installed
- Python 3.11+ (for local development)
- Postman or curl for API testing

## Step 1: Start All Services

```bash
cd MCC
docker compose up -d
```

Wait for all services to be healthy:
```bash
docker compose ps
```

Expected:
```
mongodb      healthy
redis        healthy
omr-service  healthy
```

## Step 2: Start Backend

```bash
cd backend
npm.cmd run dev
```

Verify backend is running:
```bash
curl http://127.0.0.1:4000/api/health
```

## Step 3: Create an Offline Exam

### Option A: Using Postman

1. Get admin access token (login first)
2. Create exam with these fields:

```json
{
  "name": "Math Offline Test",
  "examType": "unit_test",
  "mode": "offline",
  "batchId": "BATCH_ID",
  "subjectId": "SUBJECT_ID",
  "durationMinutes": 60,
  "startTime": "2024-01-15T10:00:00Z",
  "endTime": "2024-01-15T11:00:00Z",
  "totalMarks": 100,
  "marksPerQuestion": 1,
  "negativeMarking": true,
  "negativeMarks": 0.25,
  "omrSubmissionDeadline": "2024-01-16T23:59:59Z",
  "omrAnswerKey": [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  "questions": [
    {
      "questionId": "Q1",
      "content": { "type": "text", "value": "Question 1?" },
      "options": [
        { "_id": "O1", "content": { "type": "text", "value": "Option A" } },
        { "_id": "O2", "content": { "type": "text", "value": "Option B" } },
        { "_id": "O3", "content": { "type": "text", "value": "Option C" } },
        { "_id": "O4", "content": { "type": "text", "value": "Option D" } }
      ],
      "correctOptionIndex": 0,
      "topic": "Basic",
      "difficulty": "easy"
    }
    // ... add more questions
  ]
}
```

POST to: `http://localhost:4000/api/admin/exams`

### Option B: Using Script

```bash
# Create test data
node -e "
const axios = require('axios');
const data = {
  name: 'Test Offline Exam',
  mode: 'offline',
  examType: 'unit_test',
  // ... other fields
};
axios.post('http://localhost:4000/api/admin/exams', data, {
  headers: { Authorization: 'Bearer TOKEN' }
});
"
```

## Step 4: Test OMR Service Directly

### Test 1: Health Check

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "omr-processor",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Test 2: Process Sample Image

Create a test image or use an existing one:

```bash
curl -X POST http://localhost:5000/api/omr/process \
  -H "Content-Type: application/json" \
  -d '{
    "image_url": "https://example.com/omr-sheet.jpg",
    "questions_count": 50,
    "options_per_question": 4
  }'
```

Expected response:
```json
{
  "success": true,
  "answers": [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  "confidence_scores": [0.95, 0.87, 0.92, 0.88, 0.91, 0.89, 0.93, 0.86, 0.94, 0.90, 0.88, 0.92, 0.89, 0.91, 0.87, 0.93, 0.90, 0.88, 0.92, 0.89],
  "error": null
}
```

## Step 5: Test Backend OMR Endpoint

### Get Upload Signature

```bash
curl -X GET http://localhost:4000/api/student/omr/EXAM_ID/upload-signature \
  -H "Authorization: Bearer STUDENT_TOKEN"
```

Response:
```json
{
  "success": true,
  "data": {
    "timestamp": 1705315800,
    "signature": "abc123...",
    "apiKey": "your-api-key",
    "cloudName": "your-cloud",
    "folder": "omr-sheets/INSTITUTE_ID/EXAM_ID",
    "uploadUrl": "https://api.cloudinary.com/v1_1/your-cloud/image/upload"
  }
}
```

### Upload Image to Cloudinary

Using the signature from above:

```bash
curl -X POST https://api.cloudinary.com/v1_1/YOUR_CLOUD/image/upload \
  -F "file=@/path/to/omr-sheet.jpg" \
  -F "api_key=YOUR_API_KEY" \
  -F "timestamp=TIMESTAMP" \
  -F "signature=SIGNATURE" \
  -F "folder=omr-sheets/INSTITUTE_ID/EXAM_ID"
```

Note the returned `secure_url`.

### Submit OMR Sheet

```bash
curl -X POST http://localhost:4000/api/student/omr/EXAM_ID/submit \
  -H "Authorization: Bearer STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://res.cloudinary.com/..."
  }'
```

Expected response:
```json
{
  "success": true,
  "data": {
    "attemptId": "ATTEMPT_ID",
    "resultId": "RESULT_ID",
    "score": 18,
    "totalMarks": 20,
    "percentage": 90,
    "grade": "A+",
    "correct": 18,
    "wrong": 2,
    "unanswered": 0,
    "confidenceScores": [0.95, 0.87, ...]
  }
}
```

## Step 6: Verify Result in Database

```bash
# Connect to MongoDB
mongosh mongodb://127.0.0.1:27017/coaching_management

# Check result
db.results.findOne({ examId: ObjectId("EXAM_ID") })

# Check attempt
db.exams.findOne({ _id: ObjectId("EXAM_ID") })
```

## Troubleshooting

### OMR Service Returns Error

Check logs:
```bash
docker compose logs omr-service
```

Common issues:
- Image URL not accessible
- Image format not supported (use PNG, JPG, WEBP)
- Image too small or low quality

### Backend Can't Reach OMR Service

```bash
# Test connectivity from backend container
docker compose exec backend curl http://omr-service:5000/health

# Check OMR_SERVICE_URL in backend/.env
cat backend/.env | grep OMR_SERVICE_URL
```

### Cloudinary Upload Fails

- Verify credentials in `backend/.env`
- Check folder path permissions
- Ensure image size < 5MB

## Next: Mobile Implementation

Once backend is working, implement mobile screens:

1. **OMR Camera Screen** - Capture image
2. **OMR Preview Screen** - Show detected answers
3. **OMR Result Screen** - Display score and analysis

See `OMR_IMPLEMENTATION.md` for details.

## Testing Checklist

- [ ] All Docker services healthy
- [ ] Backend running on port 4000
- [ ] OMR service responding on port 5000
- [ ] Can create offline exam
- [ ] Can get upload signature
- [ ] Can upload image to Cloudinary
- [ ] Can submit OMR sheet
- [ ] Result created in MongoDB
- [ ] Score calculated correctly
- [ ] Confidence scores returned

## Performance Testing

Test with multiple concurrent submissions:

```bash
# Generate 10 concurrent requests
for i in {1..10}; do
  curl -X POST http://localhost:4000/api/student/omr/EXAM_ID/submit \
    -H "Authorization: Bearer TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"imageUrl": "https://..."}' &
done
wait
```

Monitor:
```bash
docker compose stats omr-service
```
