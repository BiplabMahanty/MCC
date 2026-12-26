# OMR Service

Python microservice for processing Optical Mark Recognition (OMR) sheets. Detects filled bubbles in OMR images and returns detected answers.

## Features

- Automatic bubble detection using OpenCV
- Confidence scoring for each detected answer
- Support for configurable sheet layouts
- Base64 and URL-based image input
- Docker containerization

## Setup

### Local Development

1. Install Python 3.11+
2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Run the service:
   ```bash
   python app.py
   ```

The service will start on `http://localhost:5000`

### Docker

Build and run with Docker Compose from the project root:

```bash
docker compose up omr-service
```

## API Endpoints

### Health Check

```
GET /health
```

Returns service status.

### Process OMR (URL)

```
POST /api/omr/process
Content-Type: application/json

{
  "image_url": "https://example.com/omr-sheet.jpg",
  "questions_count": 50,
  "options_per_question": 4
}
```

**Response:**
```json
{
  "success": true,
  "template": "mahapatra_50",
  "answers": [0, 1, 2, -1, 3, ...],
  "roll_number": "1234567890",
  "confidence_scores": [0.95, 0.87, 0.92, 0.0, 0.88, ...],
  "error": null
}
```

- `answers`: Array of detected option indices (0-3) or -1 for unanswered
- `confidence_scores`: Confidence level for each detection (0.0-1.0)

### Process OMR (Base64)

```
POST /api/omr/process-base64
Content-Type: application/json

{
  "image_base64": "data:image/png;base64,iVBORw0KGgo...",
  "questions_count": 50,
  "options_per_question": 4
}
```

Same response format as URL endpoint.

## OMR Sheet Format

Mahapatra Coaching Center layout (50 questions):
- Questions 1-25 in the left column
- Questions 26-50 in the right column
- 4 options (A, B, C, D) per question
- 10-column roll-number grid
- Circular bubbles for each option
- Clear spacing between bubbles

## Configuration

Environment variables in `.env`:

```
FLASK_ENV=production
PORT=5000
LOG_LEVEL=info
```

## Integration with Node Backend

The Node backend calls this service via HTTP:

```javascript
// backend/src/services/omr.service.js
const response = await axios.post(`${OMR_SERVICE_URL}/api/omr/process`, {
  image_url: imageUrl,
  questions_count: questionsCount,
  options_per_question: 4,
});
```

## Troubleshooting

### Image not detected
- Ensure image has good contrast
- Check that bubbles are clearly visible
- Verify image resolution is adequate (min 800x600)

### Low confidence scores
- Improve lighting conditions when photographing sheet
- Ensure bubbles are completely filled
- Check for image blur or distortion

### Service not responding
- Verify service is running: `curl http://localhost:5000/health`
- Check logs: `docker compose logs omr-service`
- Ensure port 5000 is not in use

## Performance

- Processing time: 1-3 seconds per sheet
- Supports concurrent requests via gunicorn workers
- Memory usage: ~200MB per worker
