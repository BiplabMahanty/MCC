# Chapter and Question API Guide

## Overview
The API allows you to:
1. Create chapters under a subject
2. Create questions with answers under a chapter
3. Manage questions with multiple content types (text, formula, image, table)

## Prerequisites
- Admin authentication token (Bearer token from login)
- Subject ID (must be active and belong to your institute)
- Institute ID (derived from authenticated user)

## API Endpoints

### 1. Create a Chapter

**Endpoint:** `POST /api/admin/chapters`

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
  "name": "Quadratic Equations",
  "code": "QUAD-EQ",
  "description": "Chapter covering quadratic equations and their solutions",
  "sortOrder": 1,
  "isActive": true
}
```

**Response (201 Created):**
```json
{
  "data": {
    "_id": "67a1b2c3d4e5f6g7h8i9j0k2",
    "instituteId": "67a1b2c3d4e5f6g7h8i9j0k0",
    "subjectId": {
      "_id": "67a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Mathematics",
      "code": "MATH"
    },
    "name": "Quadratic Equations",
    "code": "QUAD-EQ",
    "description": "Chapter covering quadratic equations and their solutions",
    "sortOrder": 1,
    "isActive": true,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

---

### 2. Create a Question with Answers

**Endpoint:** `POST /api/admin/questions`

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
  "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
  "topic": "Solving Quadratic Equations",
  "difficulty": "medium",
  "content": [
    {
      "type": "text",
      "value": "Solve the following quadratic equation:"
    },
    {
      "type": "formula",
      "value": "x^2 - 5x + 6 = 0"
    }
  ],
  "options": [
    {
      "content": [
        {
          "type": "text",
          "value": "x = 2 or x = 3"
        }
      ]
    },
    {
      "content": [
        {
          "type": "text",
          "value": "x = 1 or x = 6"
        }
      ]
    },
    {
      "content": [
        {
          "type": "text",
          "value": "x = -2 or x = -3"
        }
      ]
    },
    {
      "content": [
        {
          "type": "text",
          "value": "x = 0 or x = 5"
        }
      ]
    }
  ],
  "correctOptionIndex": 0,
  "isActive": true
}
```

**Response (201 Created):**
```json
{
  "data": {
    "_id": "67a1b2c3d4e5f6g7h8i9j0k3",
    "instituteId": "67a1b2c3d4e5f6g7h8i9j0k0",
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
    "topic": "Solving Quadratic Equations",
    "difficulty": "medium",
    "content": [
      {
        "type": "text",
        "value": "Solve the following quadratic equation:"
      },
      {
        "type": "formula",
        "value": "x^2 - 5x + 6 = 0"
      }
    ],
    "options": [
      {
        "_id": "67a1b2c3d4e5f6g7h8i9j0k4",
        "content": [
          {
            "type": "text",
            "value": "x = 2 or x = 3"
          }
        ]
      },
      {
        "_id": "67a1b2c3d4e5f6g7h8i9j0k5",
        "content": [
          {
            "type": "text",
            "value": "x = 1 or x = 6"
          }
        ]
      },
      {
        "_id": "67a1b2c3d4e5f6g7h8i9j0k6",
        "content": [
          {
            "type": "text",
            "value": "x = -2 or x = -3"
          }
        ]
      },
      {
        "_id": "67a1b2c3d4e5f6g7h8i9j0k7",
        "content": [
          {
            "type": "text",
            "value": "x = 0 or x = 5"
          }
        ]
      }
    ],
    "correctOptionIndex": 0,
    "isActive": true,
    "createdBy": "67a1b2c3d4e5f6g7h8i9j0k8",
    "updatedBy": "67a1b2c3d4e5f6g7h8i9j0k8",
    "createdAt": "2025-01-15T10:35:00.000Z",
    "updatedAt": "2025-01-15T10:35:00.000Z"
  }
}
```

---

## CURL Examples

### 1. Create Chapter

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Quadratic Equations",
    "code": "QUAD-EQ",
    "description": "Chapter covering quadratic equations and their solutions",
    "sortOrder": 1,
    "isActive": true
  }'
```

### 2. Create Question with Text Options

```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
    "topic": "Solving Quadratic Equations",
    "difficulty": "medium",
    "content": [
      {
        "type": "text",
        "value": "Solve the following quadratic equation:"
      },
      {
        "type": "formula",
        "value": "x^2 - 5x + 6 = 0"
      }
    ],
    "options": [
      {
        "content": [
          {
            "type": "text",
            "value": "x = 2 or x = 3"
          }
        ]
      },
      {
        "content": [
          {
            "type": "text",
            "value": "x = 1 or x = 6"
          }
        ]
      },
      {
        "content": [
          {
            "type": "text",
            "value": "x = -2 or x = -3"
          }
        ]
      },
      {
        "content": [
          {
            "type": "text",
            "value": "x = 0 or x = 5"
          }
        ]
      }
    ],
    "correctOptionIndex": 0,
    "isActive": true
  }'
```

### 3. Create Question with Formula Options

```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
    "topic": "Quadratic Formula",
    "difficulty": "hard",
    "content": [
      {
        "type": "text",
        "value": "Find the roots using the quadratic formula:"
      },
      {
        "type": "formula",
        "value": "2x^2 + 3x - 2 = 0"
      }
    ],
    "options": [
      {
        "content": [
          {
            "type": "formula",
            "value": "x = \frac{1}{2}, -2"
          }
        ]
      },
      {
        "content": [
          {
            "type": "formula",
            "value": "x = -\frac{1}{2}, 2"
          }
        ]
      },
      {
        "content": [
          {
            "type": "formula",
            "value": "x = 1, -\frac{3}{2}"
          }
        ]
      },
      {
        "content": [
          {
            "type": "formula",
            "value": "x = -1, \frac{3}{2}"
          }
        ]
      }
    ],
    "correctOptionIndex": 0,
    "isActive": true
  }'
```

### 4. Create Question with Table Content

```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
    "topic": "Trigonometric Values",
    "difficulty": "easy",
    "content": [
      {
        "type": "text",
        "value": "What is the value of sin(30°)?"
      },
      {
        "type": "table",
        "caption": "Standard Trigonometric Values",
        "headers": ["Angle", "sin", "cos", "tan"],
        "rows": [
          ["30°", "1/2", "√3/2", "1/√3"],
          ["45°", "1/√2", "1/√2", "1"],
          ["60°", "√3/2", "1/2", "√3"]
        ]
      }
    ],
    "options": [
      {
        "content": [
          {
            "type": "text",
            "value": "1/2"
          }
        ]
      },
      {
        "content": [
          {
            "type": "text",
            "value": "√3/2"
          }
        ]
      },
      {
        "content": [
          {
            "type": "text",
            "value": "1"
          }
        ]
      },
      {
        "content": [
          {
            "type": "text",
            "value": "√2/2"
          }
        ]
      }
    ],
    "correctOptionIndex": 0,
    "isActive": true
  }'
```

### 5. Create Multiple Questions (Bulk)

```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions/bulk \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "questions": [
      {
        "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
        "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
        "topic": "Question 1",
        "difficulty": "easy",
        "content": [
          {
            "type": "text",
            "value": "What is 2 + 2?"
          }
        ],
        "options": [
          {
            "content": [
              {
                "type": "text",
                "value": "4"
              }
            ]
          },
          {
            "content": [
              {
                "type": "text",
                "value": "5"
              }
            ]
          }
        ],
        "correctOptionIndex": 0,
        "isActive": true
      },
      {
        "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
        "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
        "topic": "Question 2",
        "difficulty": "easy",
        "content": [
          {
            "type": "text",
            "value": "What is 3 + 3?"
          }
        ],
        "options": [
          {
            "content": [
              {
                "type": "text",
                "value": "6"
              }
            ]
          },
          {
            "content": [
              {
                "type": "text",
                "value": "7"
              }
            ]
          }
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

---

## Content Block Types

### Text Block
```json
{
  "type": "text",
  "value": "Your text content here (max 5000 characters)"
}
```

### Formula Block (LaTeX)
```json
{
  "type": "formula",
  "value": "\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}"
}
```

### Image Block
```json
{
  "type": "image",
  "url": "https://example.com/image.jpg",
  "storageKey": "path/to/image",
  "alt": "Alternative text for image",
  "mimeType": "image/jpeg",
  "width": 800,
  "height": 600
}
```

### Table Block
```json
{
  "type": "table",
  "caption": "Optional caption",
  "headers": ["Column 1", "Column 2", "Column 3"],
  "rows": [
    ["Row 1 Col 1", "Row 1 Col 2", "Row 1 Col 3"],
    ["Row 2 Col 1", "Row 2 Col 2", "Row 2 Col 3"]
  ]
}
```

---

## Validation Rules

### Chapter Creation
- `subjectId`: Required, must be active and belong to your institute
- `name`: Required, 2-160 characters
- `code`: Optional, max 40 characters (auto-uppercase)
- `description`: Optional, max 1000 characters
- `sortOrder`: Optional, default 0
- `isActive`: Optional, default true

### Question Creation
- `subjectId`: Required, must be active
- `chapterId`: Optional, must be active if provided
- `topic`: Required, 1-120 characters
- `difficulty`: Required, one of: `easy`, `medium`, `hard`
- `content`: Required, 1-30 blocks
- `options`: Required, 2-8 options
- `correctOptionIndex`: Required, must be valid index (0 to options.length-1)
- `isActive`: Optional, default true

### Option Content
- Each option must have at least 1 content block
- Each option can have up to 5 content blocks
- Supported types: `text`, `formula`, `image`

### Question Content
- Each question must have at least 1 content block
- Each question can have up to 30 content blocks
- Supported types: `text`, `formula`, `image`, `table`

---

## Error Responses

### 400 Bad Request
```json
{
  "status": "error",
  "message": "Validation failed",
  "errors": [
    {
      "field": "correctOptionIndex",
      "message": "Correct option must reference an existing option."
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "status": "error",
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "status": "error",
  "message": "You do not have permission to perform this action"
}
```

### 404 Not Found
```json
{
  "status": "error",
  "message": "Resource not found"
}
```

---

## Complete Workflow Example

### Step 1: Get Subject ID
First, list subjects to get the subject ID:
```bash
curl -X GET "http://127.0.0.1:4000/api/admin/subjects?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Step 2: Create Chapter
```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "SUBJECT_ID_FROM_STEP_1",
    "name": "Chapter Name",
    "code": "CH-001",
    "description": "Chapter description",
    "sortOrder": 1,
    "isActive": true
  }'
```

### Step 3: Create Questions
Use the chapter ID from Step 2 response:
```bash
curl -X POST http://127.0.0.1:4000/api/admin/questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "SUBJECT_ID_FROM_STEP_1",
    "chapterId": "CHAPTER_ID_FROM_STEP_2",
    "topic": "Question Topic",
    "difficulty": "medium",
    "content": [...],
    "options": [...],
    "correctOptionIndex": 0,
    "isActive": true
  }'
```

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- LaTeX formulas must be valid KaTeX syntax
- Images must be uploaded separately before referencing in questions
- Maximum 100 questions can be created in a single bulk request
- Chapters and questions are soft-deleted (not physically removed)
- All data is scoped to the authenticated user's institute
