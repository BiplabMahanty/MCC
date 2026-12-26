# Chapter with Questions API Documentation

## Overview

This API allows you to create a chapter and multiple questions with answers in a single request. The chapter is created first, and then all questions are automatically associated with that chapter.

## Endpoint

**POST** `/api/admin/chapters-with-questions`

## Authentication

**Required:** Admin Bearer Token

```
Authorization: Bearer <access_token>
```

## Request Body

```json
{
  "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
  "chapterName": "Quadratic Equations",
  "chapterCode": "QUAD-EQ",
  "chapterDescription": "Chapter covering quadratic equations and their solutions",
  "questions": [
    {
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
  ]
}
```

## Request Fields

### Chapter Fields
- **subjectId** (required): MongoDB ObjectId of the subject
- **chapterName** (required): Chapter name (2-160 characters)
- **chapterCode** (optional): Chapter code (max 40 characters, auto-uppercase)
- **chapterDescription** (optional): Chapter description (max 1000 characters)

### Question Fields (array)
- **topic** (required): Question topic (1-120 characters)
- **difficulty** (required): One of `easy`, `medium`, `hard`
- **content** (required): Array of content blocks (1-30 blocks)
- **options** (required): Array of answer options (2-8 options)
- **correctOptionIndex** (required): Index of correct option (0-based)
- **isActive** (optional): Boolean, default true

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

## Response

**Status Code:** 201 Created

```json
{
  "data": {
    "chapter": {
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
      "sortOrder": 0,
      "isActive": true,
      "createdAt": "2025-01-15T10:30:00.000Z",
      "updatedAt": "2025-01-15T10:30:00.000Z"
    },
    "questions": [
      {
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
    ],
    "summary": {
      "chapterId": "67a1b2c3d4e5f6g7h8i9j0k2",
      "chapterName": "Quadratic Equations",
      "questionsCreated": 1
    }
  }
}
```

## Error Responses

### 400 Bad Request - Validation Error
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

### 400 Bad Request - Invalid Subject
```json
{
  "status": "error",
  "message": "Active subject not found.",
  "code": "INVALID_SUBJECT"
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

---

# CURL Examples

## 1. Simple Chapter with One Question (Text Options)

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Quadratic Equations",
    "chapterCode": "QUAD-EQ",
    "chapterDescription": "Chapter covering quadratic equations and their solutions",
    "questions": [
      {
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
    ]
  }'
```

## 2. Chapter with Multiple Questions

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Basic Arithmetic",
    "chapterCode": "ARITH-01",
    "chapterDescription": "Basic arithmetic operations",
    "questions": [
      {
        "topic": "Addition",
        "difficulty": "easy",
        "content": [
          {
            "type": "text",
            "value": "What is 5 + 3?"
          }
        ],
        "options": [
          {
            "content": [
              {
                "type": "text",
                "value": "8"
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
          },
          {
            "content": [
              {
                "type": "text",
                "value": "9"
              }
            ]
          }
        ],
        "correctOptionIndex": 0,
        "isActive": true
      },
      {
        "topic": "Subtraction",
        "difficulty": "easy",
        "content": [
          {
            "type": "text",
            "value": "What is 10 - 4?"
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
                "value": "5"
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

## 3. Chapter with Formula Options

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Quadratic Formula",
    "chapterCode": "QUAD-FORM",
    "questions": [
      {
        "topic": "Using Quadratic Formula",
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
                "value": "x = \\frac{1}{2}, -2"
              }
            ]
          },
          {
            "content": [
              {
                "type": "formula",
                "value": "x = -\\frac{1}{2}, 2"
              }
            ]
          },
          {
            "content": [
              {
                "type": "formula",
                "value": "x = 1, -\\frac{3}{2}"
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

## 4. Chapter with Table Content

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Trigonometry",
    "chapterCode": "TRIG-01",
    "questions": [
      {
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
          }
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

## 5. Chapter with Mixed Content Types

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Advanced Mathematics",
    "chapterCode": "ADV-MATH",
    "chapterDescription": "Advanced mathematical concepts",
    "questions": [
      {
        "topic": "Complex Equations",
        "difficulty": "hard",
        "content": [
          {
            "type": "text",
            "value": "Solve the following equation:"
          },
          {
            "type": "formula",
            "value": "\\frac{x^2 + 2x + 1}{x + 1} = 5"
          },
          {
            "type": "text",
            "value": "where x ≠ -1"
          }
        ],
        "options": [
          {
            "content": [
              {
                "type": "text",
                "value": "x = 4"
              }
            ]
          },
          {
            "content": [
              {
                "type": "text",
                "value": "x = -6"
              }
            ]
          },
          {
            "content": [
              {
                "type": "text",
                "value": "x = 4 or x = -6"
              }
            ]
          },
          {
            "content": [
              {
                "type": "text",
                "value": "No solution"
              }
            ]
          }
        ],
        "correctOptionIndex": 2,
        "isActive": true
      }
    ]
  }'
```

---

# Postman Collection

## Import into Postman

1. Open Postman
2. Click **Import** → **Raw text**
3. Paste the following JSON:

```json
{
  "info": {
    "name": "Chapter with Questions API",
    "description": "API for creating chapters with questions",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Create Chapter with Questions",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer YOUR_ACCESS_TOKEN",
            "type": "text"
          },
          {
            "key": "Content-Type",
            "value": "application/json",
            "type": "text"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"subjectId\": \"67a1b2c3d4e5f6g7h8i9j0k1\",\n  \"chapterName\": \"Quadratic Equations\",\n  \"chapterCode\": \"QUAD-EQ\",\n  \"chapterDescription\": \"Chapter covering quadratic equations and their solutions\",\n  \"questions\": [\n    {\n      \"topic\": \"Solving Quadratic Equations\",\n      \"difficulty\": \"medium\",\n      \"content\": [\n        {\n          \"type\": \"text\",\n          \"value\": \"Solve the following quadratic equation:\"\n        },\n        {\n          \"type\": \"formula\",\n          \"value\": \"x^2 - 5x + 6 = 0\"\n        }\n      ],\n      \"options\": [\n        {\n          \"content\": [\n            {\n              \"type\": \"text\",\n              \"value\": \"x = 2 or x = 3\"\n            }\n          ]\n        },\n        {\n          \"content\": [\n            {\n              \"type\": \"text\",\n              \"value\": \"x = 1 or x = 6\"\n            }\n          ]\n        },\n        {\n          \"content\": [\n            {\n              \"type\": \"text\",\n              \"value\": \"x = -2 or x = -3\"\n            }\n          ]\n        },\n        {\n          \"content\": [\n            {\n              \"type\": \"text\",\n              \"value\": \"x = 0 or x = 5\"\n            }\n          ]\n        }\n      ],\n      \"correctOptionIndex\": 0,\n      \"isActive\": true\n    }\n  ]\n}"
        },
        "url": {
          "raw": "http://127.0.0.1:4000/api/admin/chapters-with-questions",
          "protocol": "http",
          "host": ["127", "0", "0", "1"],
          "port": "4000",
          "path": ["api", "admin", "chapters-with-questions"]
        }
      },
      "response": []
    }
  ]
}
```

---

# Validation Rules

## Chapter Validation
- `subjectId`: Required, must be active and belong to your institute
- `chapterName`: Required, 2-160 characters
- `chapterCode`: Optional, max 40 characters (auto-uppercase)
- `chapterDescription`: Optional, max 1000 characters

## Question Validation
- `topic`: Required, 1-120 characters
- `difficulty`: Required, one of: `easy`, `medium`, `hard`
- `content`: Required, 1-30 blocks
- `options`: Required, 2-8 options
- `correctOptionIndex`: Required, must be valid index (0 to options.length-1)
- `isActive`: Optional, default true

## Content Block Validation
- Each question must have at least 1 content block
- Each question can have up to 30 content blocks
- Supported types: `text`, `formula`, `image`, `table`

## Option Validation
- Each option must have at least 1 content block
- Each option can have up to 5 content blocks
- Supported types: `text`, `formula`, `image`

## Bulk Limits
- Minimum 1 question per request
- Maximum 100 questions per request

---

# Notes

- All timestamps are in ISO 8601 format (UTC)
- LaTeX formulas must be valid KaTeX syntax
- Images must be uploaded separately before referencing in questions
- Chapters and questions are soft-deleted (not physically removed)
- All data is scoped to the authenticated user's institute
- The chapter is created first, then all questions are associated with it
- If any question fails validation, the entire request is rejected (no partial creation)
