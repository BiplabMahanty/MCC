# Offline Exam (OMR) Flow - Mobile Implementation

## Complete Flow

### Student Offline Exam Journey

```
1. Student views Exam List
   ↓
   Shows mode badge: 📄 OFFLINE or 🟢 ONLINE
   ↓

2. Student taps offline exam
   ↓
   ExamDetailScreen shows:
   - Mode: 📄 OFFLINE
   - All exam details
   - Button: "Submit OMR Sheet"
   ↓

3. Student taps "Submit OMR Sheet"
   ↓
   OMRCameraScreen opens
   ↓

4. Student captures/selects OMR image
   - Camera capture button
   - Gallery picker option
   - Guide overlay (A4 size)
   ↓

5. OMRPreviewScreen shows image
   - Preview of captured image
   - "Retake Photo" button
   - "Submit OMR Sheet" button
   ↓

6. Student confirms and submits
   ↓
   Backend processes:
   - Upload image to Cloudinary
   - Call Python OMR service
   - Detect filled bubbles
   - Calculate score
   - Create Result record
   ↓

7. Result displayed
   - Score, grade, analysis
   - Confidence scores
   - Can view result anytime
```

---

## Files Created

### Mobile Screens

1. **OMRCameraScreen.js**
   - Camera capture with guide overlay
   - Gallery picker fallback
   - Permission handling
   - Image preview before submission

2. **OMRPreviewScreen.js**
   - Shows captured image
   - Retake option
   - Submit button with loading state
   - Calls backend API

3. **useOMR.js** (Hook)
   - `useOMRUploadSignature()` - Get Cloudinary signature
   - `useSubmitOMR()` - Upload image and submit
   - `useOMRAttempt()` - Get attempt details

### Updated Screens

1. **ExamDetailScreen.js**
   - Added mode badge (Online/Offline)
   - Different button for offline: "Submit OMR Sheet"
   - Different button for online: "Start exam"
   - Shows omr_submitted status

2. **ExamListScreen.js**
   - Mode badge on student exam cards
   - 📄 OFFLINE (yellow) or 🟢 ONLINE (green)

3. **RootNavigator.js**
   - Added OMRCamera route
   - Added OMRPreview route

---

## API Endpoints Used

```
GET  /api/student/omr/:examId/upload-signature
     → Returns Cloudinary upload credentials

POST /api/student/omr/:examId/submit
     → Submits OMR image URL
     → Returns score, grade, result

GET  /api/student/omr/:examId/attempt
     → Gets attempt details
```

---

## How Student Submits OMR

### Step 1: Get Upload Signature
```javascript
GET /api/student/omr/EXAM_ID/upload-signature
Response: {
  timestamp: 1705315800,
  signature: "abc123...",
  apiKey: "key",
  cloudName: "cloud",
  folder: "omr-sheets/INSTITUTE_ID/EXAM_ID",
  uploadUrl: "https://api.cloudinary.com/..."
}
```

### Step 2: Upload Image to Cloudinary
```javascript
POST https://api.cloudinary.com/v1_1/CLOUD/image/upload
FormData:
  - file: image binary
  - api_key: from signature
  - timestamp: from signature
  - signature: from signature
  - folder: from signature

Response: {
  secure_url: "https://res.cloudinary.com/..."
}
```

### Step 3: Submit to Backend
```javascript
POST /api/student/omr/EXAM_ID/submit
Body: {
  imageUrl: "https://res.cloudinary.com/..."
}

Response: {
  attemptId: "...",
  resultId: "...",
  score: 18,
  totalMarks: 20,
  percentage: 90,
  grade: "A+",
  correct: 18,
  wrong: 2,
  unanswered: 0,
  confidenceScores: [0.95, 0.87, ...]
}
```

---

## Mode Badge Display

### Exam List (Student)
```
┌─────────────────────────────────┐
│ Math Unit Test                  │
│ Batch A · Mathematics           │
│ ┌─────────────┐ ┌──────────┐   │
│ │ PUBLISHED   │ │📄 OFFLINE│   │
│ └─────────────┘ └──────────┘   │
│ 📅 Jan 15, 2024 · 60 min · 100 │
└─────────────────────────────────┘
```

### Exam Detail
```
Type:        Unit Test
Mode:        📄 OFFLINE (yellow badge)
Session:     2024-2025
Batch:       Batch A
...
```

---

## Navigation Flow

```
StudentHome
    ↓
StudentExamList
    ↓
ExamDetail (mode: offline)
    ↓
OMRCamera (capture image)
    ↓
OMRPreview (confirm image)
    ↓
StudentExamResult (show score)
```

---

## Key Features

✅ Camera capture with guide overlay
✅ Gallery picker fallback
✅ Image preview before submission
✅ Automatic image upload to Cloudinary
✅ Backend processes OMR sheet
✅ Score calculated automatically
✅ Result displayed immediately
✅ Mode badge on all exam lists
✅ Different flow for online vs offline
✅ Permission handling for camera

---

## Testing Checklist

- [ ] Exam list shows mode badge (Online/Offline)
- [ ] Offline exam detail shows "Submit OMR Sheet" button
- [ ] Online exam detail shows "Start exam" button
- [ ] Camera screen opens with guide overlay
- [ ] Can capture image with camera
- [ ] Can pick image from gallery
- [ ] Preview screen shows captured image
- [ ] Can retake photo
- [ ] Submit button uploads and processes
- [ ] Result displays after submission
- [ ] Score calculated correctly
- [ ] Grade displayed correctly
- [ ] Confidence scores shown

---

## Environment Setup

Make sure these are configured:

**Backend (.env)**
```
OMR_SERVICE_URL=http://omr-service:5000
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

**Mobile (.env)**
```
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api
```

---

## Next Steps

1. Test complete flow end-to-end
2. Add admin web form to create offline exams
3. Add admin web results page with OMR image display
4. Add confidence score visualization
5. Add OMR sheet template customization
