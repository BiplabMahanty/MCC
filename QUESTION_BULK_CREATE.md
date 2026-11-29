# Question Bulk Create API - Complete Guide (Single File)

## API Endpoint
```
POST /api/admin/questions/bulk
```

## Authentication
Admin Bearer token required in Authorization header

---

## CURL COMMAND TEMPLATE (Copy & Paste Ready)

Replace these placeholders:
- `YOUR_ACCESS_TOKEN` - Your admin access token
- `SUBJECT_ID` - MongoDB ObjectId of the subject
- `CHAPTER_ID` - MongoDB ObjectId of the chapter
- `http://127.0.0.1:4000` - Your API base URL

### Basic Template
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Topic Name",
        "difficulty": "easy|medium|hard",
        "content": [
          {"type": "text", "value": "Question text"}
        ],
        "options": [
          {"content": [{"type": "text", "value": "Option A"}]},
          {"content": [{"type": "text", "value": "Option B"}]},
          {"content": [{"type": "text", "value": "Option C"}]},
          {"content": [{"type": "text", "value": "Option D"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

---

## READY-TO-USE CURL EXAMPLES

### 1. Single Simple Question
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Basic Arithmetic",
        "difficulty": "easy",
        "content": [{"type": "text", "value": "What is 2 + 2?"}],
        "options": [
          {"content": [{"type": "text", "value": "3"}]},
          {"content": [{"type": "text", "value": "4"}]},
          {"content": [{"type": "text", "value": "5"}]},
          {"content": [{"type": "text", "value": "6"}]}
        ],
        "correctOptionIndex": 1,
        "isActive": true
      }
    ]
  }'
```

### 2. Multiple Questions
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Quadratic Equations",
        "difficulty": "medium",
        "content": [{"type": "text", "value": "Solve: x² + 5x + 6 = 0"}],
        "options": [
          {"content": [{"type": "text", "value": "x = -2, x = -3"}]},
          {"content": [{"type": "text", "value": "x = 2, x = 3"}]},
          {"content": [{"type": "text", "value": "x = -2, x = 3"}]},
          {"content": [{"type": "text", "value": "x = 2, x = -3"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      },
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Quadratic Formula",
        "difficulty": "hard",
        "content": [{"type": "text", "value": "Solve: 2x² - 7x + 3 = 0"}],
        "options": [
          {"content": [{"type": "text", "value": "x = 3, x = 0.5"}]},
          {"content": [{"type": "text", "value": "x = 1, x = 1.5"}]},
          {"content": [{"type": "text", "value": "x = 2, x = 0.75"}]},
          {"content": [{"type": "text", "value": "x = -3, x = -0.5"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

### 3. Question with LaTeX Formula
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Quadratic Formula",
        "difficulty": "hard",
        "content": [
          {"type": "text", "value": "What is the quadratic formula?"},
          {"type": "formula", "value": "x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}"}
        ],
        "options": [
          {"content": [{"type": "formula", "value": "x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}"}]},
          {"content": [{"type": "formula", "value": "x = \\frac{b \\pm \\sqrt{b^2-4ac}}{2a}"}]},
          {"content": [{"type": "formula", "value": "x = \\frac{-b \\pm \\sqrt{b^2+4ac}}{2a}"}]},
          {"content": [{"type": "formula", "value": "x = \\frac{-b \\pm \\sqrt{4ac-b^2}}{2a}"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

### 4. Question with Table
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Periodic Table",
        "difficulty": "easy",
        "content": [
          {"type": "text", "value": "Which element has atomic number 6?"},
          {
            "type": "table",
            "caption": "Elements Reference",
            "headers": ["Element", "Symbol", "Atomic Number"],
            "rows": [
              ["Hydrogen", "H", "1"],
              ["Helium", "He", "2"],
              ["Lithium", "Li", "3"],
              ["Beryllium", "Be", "4"],
              ["Boron", "B", "5"],
              ["Carbon", "C", "6"]
            ]
          }
        ],
        "options": [
          {"content": [{"type": "text", "value": "Carbon"}]},
          {"content": [{"type": "text", "value": "Boron"}]},
          {"content": [{"type": "text", "value": "Nitrogen"}]},
          {"content": [{"type": "text", "value": "Oxygen"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

### 5. Question with Image
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Geometry Shapes",
        "difficulty": "easy",
        "content": [
          {"type": "text", "value": "Identify the shape:"},
          {
            "type": "image",
            "url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/institutes/INSTITUTE_ID/questions/triangle.png",
            "storageKey": "institutes/INSTITUTE_ID/questions/triangle.png",
            "alt": "A triangle shape",
            "mimeType": "image/png",
            "width": 400,
            "height": 300
          }
        ],
        "options": [
          {"content": [{"type": "text", "value": "Triangle"}]},
          {"content": [{"type": "text", "value": "Square"}]},
          {"content": [{"type": "text", "value": "Circle"}]},
          {"content": [{"type": "text", "value": "Pentagon"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

### 6. Mixed Content Question
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_ID",
        "topic": "Physics Motion",
        "difficulty": "hard",
        "content": [
          {"type": "text", "value": "A ball is thrown upward with initial velocity 20 m/s. Using the equation:"},
          {"type": "formula", "value": "h(t) = v_0 t - \\frac{1}{2}gt^2"},
          {"type": "text", "value": "Find the maximum height (g = 10 m/s²)"}
        ],
        "options": [
          {"content": [{"type": "text", "value": "20 meters"}]},
          {"content": [{"type": "text", "value": "40 meters"}]},
          {"content": [{"type": "text", "value": "10 meters"}]},
          {"content": [{"type": "text", "value": "30 meters"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

### 7. Chapter-wise Questions (Different Chapters)
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_1_ID",
        "topic": "Chapter 1 - Basics",
        "difficulty": "easy",
        "content": [{"type": "text", "value": "What is the basic concept?"}],
        "options": [
          {"content": [{"type": "text", "value": "Option A"}]},
          {"content": [{"type": "text", "value": "Option B"}]},
          {"content": [{"type": "text", "value": "Option C"}]},
          {"content": [{"type": "text", "value": "Option D"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      },
      {
        "subjectId": "SUBJECT_ID",
        "chapterId": "CHAPTER_2_ID",
        "topic": "Chapter 2 - Advanced",
        "difficulty": "hard",
        "content": [{"type": "text", "value": "What is the advanced concept?"}],
        "options": [
          {"content": [{"type": "text", "value": "Option A"}]},
          {"content": [{"type": "text", "value": "Option B"}]},
          {"content": [{"type": "text", "value": "Option C"}]},
          {"content": [{"type": "text", "value": "Option D"}]}
        ],
        "correctOptionIndex": 1,
        "isActive": true
      }
    ]
  }'
```

### 8. Batch of 10 Questions
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q1", "difficulty": "easy", "content": [{"type": "text", "value": "Q1"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 0, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q2", "difficulty": "easy", "content": [{"type": "text", "value": "Q2"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 1, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q3", "difficulty": "medium", "content": [{"type": "text", "value": "Q3"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 2, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q4", "difficulty": "medium", "content": [{"type": "text", "value": "Q4"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 0, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q5", "difficulty": "hard", "content": [{"type": "text", "value": "Q5"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 3, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q6", "difficulty": "hard", "content": [{"type": "text", "value": "Q6"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 1, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q7", "difficulty": "easy", "content": [{"type": "text", "value": "Q7"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 2, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q8", "difficulty": "medium", "content": [{"type": "text", "value": "Q8"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 0, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q9", "difficulty": "hard", "content": [{"type": "text", "value": "Q9"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 3, "isActive": true},
      {"subjectId": "SUBJECT_ID", "chapterId": "CHAPTER_ID", "topic": "Q10", "difficulty": "easy", "content": [{"type": "text", "value": "Q10"}], "options": [{"content": [{"type": "text", "value": "A"}]}, {"content": [{"type": "text", "value": "B"}]}, {"content": [{"type": "text", "value": "C"}]}, {"content": [{"type": "text", "value": "D"}]}], "correctOptionIndex": 1, "isActive": true}
    ]
  }'
```

---

## POWERSHELL SCRIPT (Copy & Paste Ready)

```powershell
# Function to create bulk questions
function New-BulkQuestions {
    param(
        [Parameter(Mandatory=$true)]
        [string]$AccessToken,
        
        [Parameter(Mandatory=$true)]
        [string]$SubjectId,
        
        [Parameter(Mandatory=$true)]
        [array]$Questions,
        
        [Parameter(Mandatory=$false)]
        [string]$ApiUrl = "http://127.0.0.1:4000/api"
    )
    
    $headers = @{
        Authorization = "Bearer $AccessToken"
        "Content-Type" = "application/json"
    }
    
    $body = @{
        questions = $Questions
    } | ConvertTo-Json -Depth 10
    
    try {
        $response = Invoke-RestMethod `
            -Method Post `
            -Uri "$ApiUrl/admin/questions/bulk" `
            -Headers $headers `
            -Body $body
        
        Write-Host "✓ Successfully created $($response.count) question(s)" -ForegroundColor Green
        return $response
    }
    catch {
        Write-Host "✗ Error: $($_.Exception.Message)" -ForegroundColor Red
        throw
    }
}

# Usage Example
$token = "YOUR_ACCESS_TOKEN"
$subjectId = "SUBJECT_ID"

$questions = @(
    @{
        subjectId = $subjectId
        chapterId = "CHAPTER_ID"
        topic = "Quadratic Equations"
        difficulty = "medium"
        content = @(
            @{ type = "text"; value = "Solve: x² + 5x + 6 = 0" }
        )
        options = @(
            @{ content = @(@{ type = "text"; value = "x = -2, x = -3" }) },
            @{ content = @(@{ type = "text"; value = "x = 2, x = 3" }) },
            @{ content = @(@{ type = "text"; value = "x = -2, x = 3" }) },
            @{ content = @(@{ type = "text"; value = "x = 2, x = -3" }) }
        )
        correctOptionIndex = 0
        isActive = $true
    }
)

New-BulkQuestions -AccessToken $token -SubjectId $subjectId -Questions $questions
```

---

## CONSTRAINTS & LIMITS

| Constraint | Min | Max | Notes |
|-----------|-----|-----|-------|
| Questions per request | 1 | 100 | Batch size |
| Content blocks per question | 1 | 30 | - |
| Options per question | 2 | 8 | - |
| Option content blocks | 1 | 5 | - |
| Text value length | 1 | 5000 | chars |
| Formula value length | 1 | 2000 | chars |
| Topic length | 1 | 120 | chars |
| Image size | - | 5 MB | - |
| Table headers | 1 | 12 | columns |
| Table rows | 1 | 30 | rows |

---

## CONTENT BLOCK TYPES

### Text Block
```json
{"type": "text", "value": "Your text here (max 5000 chars)"}
```

### Formula Block (LaTeX)
```json
{"type": "formula", "value": "\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}"}
```

### Image Block
```json
{
  "type": "image",
  "url": "https://cloudinary-url.com/image.png",
  "storageKey": "institutes/INSTITUTE_ID/questions/image.png",
  "alt": "Image description",
  "mimeType": "image/png|image/jpeg|image/webp|image/svg+xml",
  "width": 400,
  "height": 300
}
```

### Table Block
```json
{
  "type": "table",
  "caption": "Table title",
  "headers": ["Column 1", "Column 2", "Column 3"],
  "rows": [
    ["Row 1 Col 1", "Row 1 Col 2", "Row 1 Col 3"],
    ["Row 2 Col 1", "Row 2 Col 2", "Row 2 Col 3"]
  ]
}
```

---

## COMMON LATEX FORMULAS

| Formula | LaTeX |
|---------|-------|
| Quadratic | `\frac{-b \pm \sqrt{b^2-4ac}}{2a}` |
| Pythagorean | `a^2 + b^2 = c^2` |
| Distance | `d = \sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}` |
| Slope | `m = \frac{y_2-y_1}{x_2-x_1}` |
| Area Circle | `A = \pi r^2` |
| Circumference | `C = 2\pi r` |
| Volume Sphere | `V = \frac{4}{3}\pi r^3` |
| Derivative | `\frac{d}{dx}f(x)` |
| Integral | `\int_a^b f(x)dx` |

---

## SUCCESS RESPONSE (201 Created)

```json
{
  "data": [
    {
      "_id": "ObjectId",
      "subjectId": {
        "_id": "ObjectId",
        "name": "Subject Name",
        "code": "CODE"
      },
      "chapterId": {
        "_id": "ObjectId",
        "name": "Chapter Name",
        "code": "CH1",
        "subjectId": "ObjectId"
      },
      "topic": "Topic Name",
      "difficulty": "easy|medium|hard",
      "content": [...],
      "options": [...],
      "correctOptionIndex": 0,
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "count": 1,
  "message": "Successfully created 1 question(s)."
}
```

---

## ERROR RESPONSES

### Invalid Subject (400)
```json
{
  "error": "Active subject not found.",
  "code": "INVALID_SUBJECT",
  "statusCode": 400
}
```

### Invalid Chapter (400)
```json
{
  "error": "Active chapter does not belong to the selected subject.",
  "code": "INVALID_CHAPTER",
  "statusCode": 400
}
```

### Bulk Validation Error (400)
```json
{
  "error": "Validation failed for 1 question(s).",
  "code": "BULK_VALIDATION_ERROR",
  "statusCode": 400,
  "details": [
    {
      "index": 0,
      "topic": "Question Topic",
      "error": "Active subject not found."
    }
  ]
}
```

### Invalid LaTeX (400)
```json
{
  "error": "Validation failed.",
  "code": "VALIDATION_ERROR",
  "statusCode": 400,
  "details": [
    {
      "field": "content[1].value",
      "message": "Enter valid LaTeX."
    }
  ]
}
```

### Unauthorized (401)
```json
{
  "error": "Unauthorized",
  "code": "UNAUTHORIZED",
  "statusCode": 401
}
```

---

## HOW TO GET REQUIRED IDs

### Get Access Token
```bash
curl -X POST http://127.0.0.1:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "your-password"}'
```

### Get Subject ID
```bash
curl -X GET "http://127.0.0.1:4000/api/admin/subjects?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Get Chapter ID
```bash
curl -X GET "http://127.0.0.1:4000/api/admin/chapters?subjectId=SUBJECT_ID&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## QUICK TIPS

1. Always include chapterId for better organization
2. Test LaTeX formulas before bulk upload
3. Pre-upload images before including them
4. Use consistent difficulty levels
5. Batch up to 100 questions for efficiency
6. Include descriptive alt text for images
7. Verify table row/column alignment
8. Use topic field for easy searching
9. Check response count to verify all created
10. Set isActive: false for draft questions

---

## WORKFLOW

1. Get access token from login endpoint
2. Get subject ID from subjects list
3. Get chapter ID from chapters list
4. Choose a curl command from above
5. Replace SUBJECT_ID, CHAPTER_ID, YOUR_ACCESS_TOKEN
6. Run the curl command
7. Check response for success or errors

---

**Status:** ✅ Production Ready
**Version:** 1.0
**Last Updated:** 2024

