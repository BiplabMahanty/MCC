# OMR Feature Implementation Guide

## What Was Done

### 1. Database Models Updated

#### Exam Model (`backend/src/models/Exam.js`)
Added fields to support both online and offline exams:
- `mode`: 'online' or 'offline' (default: 'online')
- `omrSubmissionDeadline`: Deadline for OMR sheet submission
- `omrAnswerKey`: Array of correct option indices [0, 1, 2, 3, ...]
- New index on `mode` for efficient filtering

#### ExamAttempt Model (`backend/src/models/ExamAttempt.js`)
Added fields for offline exam submissions:
- `omrImageUrl`: URL of uploaded OMR sheet image
- `omrImageStorageKey`: Storage key for the image
- `omrDetectedAnswers`: Array of detected answers from image
- `omrConfidenceScores`: Confidence level for each detection
- `omrSubmittedAt`: Timestamp of OMR submission
- New status: 'omr_submitted'

### 2. Python OMR Service (`omr-service/`)

**Files Created:**
- `app.py` - Flask API server
- `src/omr_processor.py` - Core OMR detection logic
- `requirements.txt` - Python dependencies
- `Dockerfile` - Container configuration
- `.env` - Environment variables
- `README.md` - Service documentation

**Features:**
- Detects filled bubbles in OMR sheet images
- Returns detected answers and confidence scores
- Supports both URL and Base64 image input
- Configurable sheet layout (questions, options)
- Health check endpoint
- Docker containerized

**Endpoints:**
- `GET /health` - Health check
- `POST /api/omr/process` - Process image from URL
- `POST /api/omr/process-base64` - Process Base64 image

### 3. Node Backend Integration

**Files Created:**
- `backend/src/services/omr.service.js` - OMR business logic
- `backend/src/controllers/omr.controller.js` - Request handlers
- `backend/src/routes/omr.routes.js` - API routes

**Features:**
- Calls Python OMR service for image processing
- Calculates scores based on answer key
- Handles negative marking
- Stores results in MongoDB
- Generates Cloudinary upload signatures

**API Endpoints:**
- `GET /api/student/omr/:examId/upload-signature` - Get upload signature
- `POST /api/student/omr/:examId/submit` - Submit OMR sheet
- `GET /api/student/omr/:examId/attempt` - Get attempt details

### 4. Docker Compose Updated

Added OMR service to `docker-compose.yml`:
```yaml
omr-service:
  build: ./omr-service
  ports:
    - "5000:5000"
  healthcheck: enabled
```

### 5. Environment Configuration

Updated `backend/.env`:
```
OMR_SERVICE_URL=http://omr-service:5000
```

---

## How It Works

### Offline Exam Flow

```
1. Admin creates exam with mode='offline'
   - Sets omrAnswerKey: [0, 1, 2, 3, ...]
   - Sets omrSubmissionDeadline
   - Publishes exam

2. Student takes paper exam
   - Fills OMR sheet bubbles

3. Student uploads OMR image
   - Gets Cloudinary upload signature
   - Uploads image to Cloudinary
   - Submits image URL to backend

4. Backend processes OMR
   - Calls Python service with image URL
   - Python detects filled bubbles
   - Returns detected answers array

5. Backend calculates score
   - Compares detected answers with omrAnswerKey
   - Applies marking rules (negative marking, etc.)
   - Creates Result record

6. Student views result
   - Score, grade, analysis
   - Confidence scores for each question
```

### Online Exam Flow (Unchanged)

```
1. Student opens exam in app
2. ExamEngineScreen shows questions
3. Student selects answers in real-time
4. Timer auto-submits on expiry
5. Result calculated and displayed
```

---

## Database Schema Changes

### Exam Collection
```javascript
{
  // ... existing fields ...
  mode: 'offline',                    // NEW
  omrSubmissionDeadline: Date,        // NEW
  omrAnswerKey: [0, 1, 2, 3, ...],   // NEW
}
```

### ExamAttempt Collection
```javascript
{
  // ... existing fields ...
  omrImageUrl: 'https://...',         // NEW
  omrImageStorageKey: 'key',          // NEW
  omrDetectedAnswers: [0, 1, 2, ...], // NEW
  omrConfidenceScores: [0.95, ...],   // NEW
  omrSubmittedAt: Date,               // NEW
}
```

---

## Running the System

### Start All Services

```bash
# From project root
docker compose up -d

# Verify all services are healthy
docker compose ps
```

Expected output:
```
mongodb      healthy
redis        healthy
omr-service  healthy
```

### Test OMR Service

```bash
# Health check
curl http://localhost:5000/health

# Process image from URL
curl -X POST http://localhost:5000/api/omr/process \
  -H "Content-Type: application/json" \
  -d '{
    "image_url": "https://example.com/omr.jpg",
    "questions_count": 50,
    "options_per_question": 4
  }'
```

### Test Backend OMR Endpoint

```bash
# Get upload signature
curl -X GET http://localhost:4000/api/student/omr/EXAM_ID/upload-signature \
  -H "Authorization: Bearer ACCESS_TOKEN"

# Submit OMR sheet
curl -X POST http://localhost:4000/api/student/omr/EXAM_ID/submit \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://cloudinary.com/..."
  }'
```

---

## Next Steps

### Phase 5 - Mobile Implementation

1. **Create OMR Camera Screen**
   - Camera capture component
   - Image preview
   - Upload progress indicator

2. **Update Exam List**
   - Show mode badge (Online/Offline)
   - Filter by mode
   - Different flow for offline exams

3. **Create OMR Submission Screen**
   - Upload image
   - Show detected answers
   - Confirm submission

4. **Update Result Screen**
   - Show confidence scores
   - Highlight low-confidence answers
   - Display OMR image

### Admin Web Implementation

1. **Exam Form Updates**
   - Mode selector (Online/Offline)
   - OMR answer key input
   - Submission deadline picker

2. **Exam List Updates**
   - Mode badge
   - Filter by mode

3. **Results Page**
   - Show OMR image
   - Display confidence scores
   - Confidence-based sorting

---

## Configuration

### OMR Sheet Layout

Current configuration (in `omr_processor.py`):
```python
questions_per_row = 5
options_per_question = 4
total_questions = 100
```

To change layout, update these values in:
- `omr-service/src/omr_processor.py`
- `backend/src/services/omr.service.js` (when calling service)

### Marking Rules

Configured in exam creation:
- `marksPerQuestion`: Points per correct answer
- `negativeMarking`: Enable/disable negative marking
- `negativeMarks`: Points deducted for wrong answer
- `totalMarks`: Total marks for exam

---

## Troubleshooting

### OMR Service Not Starting
```bash
# Check logs
docker compose logs omr-service

# Rebuild image
docker compose build omr-service
docker compose up omr-service
```

### Image Processing Fails
- Ensure image has good contrast
- Check image resolution (min 800x600)
- Verify bubbles are clearly visible
- Check file size (max 5MB)

### Backend Can't Reach OMR Service
- Verify service is running: `docker compose ps`
- Check `OMR_SERVICE_URL` in backend `.env`
- Ensure Docker network connectivity

---

## Performance Considerations

- OMR processing: 1-3 seconds per sheet
- Image upload: Depends on network speed
- Result calculation: <100ms
- Concurrent processing: Limited by gunicorn workers (default: 2)

To increase capacity:
```yaml
# docker-compose.yml
omr-service:
  environment:
    WORKERS: 4  # Increase workers
```

---

## Security Notes

- OMR images stored on Cloudinary (not in MongoDB)
- Answer keys stored in MongoDB (encrypted at rest)
- Detected answers compared server-side only
- No answer key exposed to client
- Submission deadline enforced server-side
