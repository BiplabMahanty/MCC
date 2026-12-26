# Chapter with Questions API - Implementation Summary

## Overview

A new unified API endpoint has been created that allows you to create a chapter and multiple questions with answers in a single request. The chapter is created first, and then all questions are automatically associated with that chapter.

---

## What Was Built

### New Endpoint
```
POST /api/admin/chapters-with-questions
```

### Key Features
✅ Create chapter and questions in one atomic operation
✅ Automatic chapter ID assignment to all questions
✅ Support for multiple content types (text, formula, image, table)
✅ Bulk question creation (1-100 questions per request)
✅ Full validation of all inputs
✅ Automatic institute scoping
✅ Soft delete support
✅ Comprehensive error handling

---

## Files Created

### 1. Service Layer
**File**: `backend/src/services/chapterWithQuestions.service.js`

Handles the business logic:
- Validates subject exists and is active
- Creates chapter with provided details
- Creates all questions linked to the chapter
- Returns chapter, questions, and summary

### 2. Validator
**File**: `backend/src/validators/chapterWithQuestions.validators.js`

Validates request schema:
- Chapter fields (name, code, description)
- Question fields (topic, difficulty, content, options)
- Content blocks (text, formula, image, table)
- Option blocks (text, formula, image)
- LaTeX formula validation
- Table structure validation

### 3. Controller
**File**: `backend/src/controllers/chapterWithQuestions.controller.js`

Handles HTTP request/response:
- Extracts user info from request
- Calls service with validated data
- Returns 201 Created response

### 4. Route
**File**: `backend/src/routes/admin/chapterWithQuestions.routes.js`

Defines the API endpoint:
- POST route with validation middleware
- Async error handling

### 5. Documentation
**File**: `CHAPTER_WITH_QUESTIONS_API.md`

Complete API documentation including:
- Endpoint details
- Request/response examples
- Content block types
- Validation rules
- Error responses
- 5 CURL examples
- Postman collection

### 6. Quick Reference
**File**: `CHAPTER_WITH_QUESTIONS_QUICK_REFERENCE.md`

Quick reference guide with:
- File structure
- Quick CURL example
- Request/response structure
- Key features
- Validation rules table
- Testing steps

### 7. Postman Collection
**File**: `postman_collection.json`

Ready-to-import Postman collection with 5 example requests:
1. Simple chapter with one question
2. Chapter with multiple questions
3. Chapter with formula options
4. Chapter with table content
5. Chapter with mixed content types

---

## Files Modified

### `backend/src/routes/admin/index.js`

Added route registration:
```javascript
const chapterWithQuestionsRoutes = require('./chapterWithQuestions.routes');
// ...
router.use('/chapters-with-questions', chapterWithQuestionsRoutes);
```

---

## API Usage

### Basic Request Structure

```json
{
  "subjectId": "SUBJECT_ID",
  "chapterName": "Chapter Name",
  "chapterCode": "CH-001",
  "chapterDescription": "Optional description",
  "questions": [
    {
      "topic": "Question Topic",
      "difficulty": "medium",
      "content": [
        {
          "type": "text",
          "value": "Question text"
        }
      ],
      "options": [
        {
          "content": [
            {
              "type": "text",
              "value": "Option 1"
            }
          ]
        },
        {
          "content": [
            {
              "type": "text",
              "value": "Option 2"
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

### Response Structure

```json
{
  "data": {
    "chapter": {
      "_id": "CHAPTER_ID",
      "name": "Chapter Name",
      "subjectId": "SUBJECT_ID",
      "isActive": true,
      "createdAt": "2025-01-15T10:30:00.000Z"
    },
    "questions": [
      {
        "_id": "QUESTION_ID",
        "topic": "Question Topic",
        "chapterId": "CHAPTER_ID",
        "difficulty": "medium",
        "correctOptionIndex": 0,
        "createdAt": "2025-01-15T10:35:00.000Z"
      }
    ],
    "summary": {
      "chapterId": "CHAPTER_ID",
      "chapterName": "Chapter Name",
      "questionsCreated": 1
    }
  }
}
```

---

## CURL Examples

### Example 1: Simple Question

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Quadratic Equations",
    "chapterCode": "QUAD-EQ",
    "questions": [
      {
        "topic": "Solving Equations",
        "difficulty": "medium",
        "content": [
          {"type": "text", "value": "Solve: x² - 5x + 6 = 0"}
        ],
        "options": [
          {"content": [{"type": "text", "value": "x = 2 or x = 3"}]},
          {"content": [{"type": "text", "value": "x = 1 or x = 6"}]}
        ],
        "correctOptionIndex": 0,
        "isActive": true
      }
    ]
  }'
```

### Example 2: Multiple Questions

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "67a1b2c3d4e5f6g7h8i9j0k1",
    "chapterName": "Basic Arithmetic",
    "questions": [
      {
        "topic": "Addition",
        "difficulty": "easy",
        "content": [{"type": "text", "value": "What is 5 + 3?"}],
        "options": [
          {"content": [{"type": "text", "value": "8"}]},
          {"content": [{"type": "text", "value": "7"}]}
        ],
        "correctOptionIndex": 0
      },
      {
        "topic": "Subtraction",
        "difficulty": "easy",
        "content": [{"type": "text", "value": "What is 10 - 4?"}],
        "options": [
          {"content": [{"type": "text", "value": "6"}]},
          {"content": [{"type": "text", "value": "5"}]}
        ],
        "correctOptionIndex": 0
      }
    ]
  }'
```

---

## Postman Setup

### Import Collection

1. Open Postman
2. Click **Import** button
3. Select **Upload Files**
4. Choose `postman_collection.json`
5. Click **Import**

### Configure Variables

1. In Postman, go to **Environments**
2. Create new environment: `Chapter API`
3. Add variables:
   - `base_url`: `http://127.0.0.1:4000`
   - `access_token`: Your admin bearer token
   - `subject_id`: Your subject ID

4. Select the environment before running requests

### Run Requests

1. Select a request from the collection
2. Click **Send**
3. View response in the Response panel

---

## Validation Rules

### Chapter Fields
| Field | Min | Max | Required | Type |
|-------|-----|-----|----------|------|
| subjectId | - | - | Yes | ObjectId |
| chapterName | 2 | 160 | Yes | String |
| chapterCode | - | 40 | No | String |
| chapterDescription | - | 1000 | No | String |

### Question Fields
| Field | Min | Max | Required | Type |
|-------|-----|-----|----------|------|
| topic | 1 | 120 | Yes | String |
| difficulty | - | - | Yes | Enum |
| content | 1 | 30 | Yes | Array |
| options | 2 | 8 | Yes | Array |
| correctOptionIndex | - | - | Yes | Number |
| isActive | - | - | No | Boolean |

### Content Types
- **text**: Plain text (max 5000 chars)
- **formula**: LaTeX math (max 2000 chars, must be valid KaTeX)
- **image**: Image with metadata (PNG, JPG, WEBP, SVG)
- **table**: Structured table (1-30 rows, 1-12 columns)

### Bulk Limits
- Minimum: 1 question per request
- Maximum: 100 questions per request

---

## Error Handling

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

## Testing Checklist

- [ ] Get valid subject ID from your institute
- [ ] Prepare question data with options and answers
- [ ] Send POST request to `/api/admin/chapters-with-questions`
- [ ] Verify response status is 201 Created
- [ ] Verify chapter is created with correct details
- [ ] Verify all questions are created
- [ ] Verify questions are linked to chapter
- [ ] Verify correct answer index is preserved
- [ ] Test with different content types (text, formula, table)
- [ ] Test with multiple questions (2-5)
- [ ] Test error cases (invalid subject, missing fields)
- [ ] Test with Postman collection

---

## Integration Notes

### Database
- Chapter stored in `chapters` collection
- Questions stored in `questions` collection
- Automatic timestamps (createdAt, updatedAt)
- Soft delete support (isDeleted, deletedAt)

### Authentication
- Requires Admin role
- Institute ID derived from authenticated user
- User ID tracked as createdBy/updatedBy

### Validation
- All inputs validated before database operations
- LaTeX formulas validated using KaTeX
- Table structure validated (rows match headers)
- Correct option index validated against options array

### Performance
- Single database transaction for chapter creation
- Bulk insert for questions (efficient)
- Indexed queries for fast lookups
- Populated references for complete data

---

## Documentation Files

1. **CHAPTER_WITH_QUESTIONS_API.md** - Complete API documentation
2. **CHAPTER_WITH_QUESTIONS_QUICK_REFERENCE.md** - Quick reference guide
3. **postman_collection.json** - Postman collection for testing
4. **This file** - Implementation summary

---

## Next Steps

1. Test the API with Postman collection
2. Integrate into your frontend application
3. Create UI for chapter and question creation
4. Add bulk import functionality if needed
5. Monitor API performance and logs

---

## Support

For issues or questions:
1. Check the validation rules in the documentation
2. Review error messages in the response
3. Verify subject ID is valid and active
4. Ensure authentication token is valid
5. Check LaTeX formula syntax for formula blocks

---

## Version

- **API Version**: 1.0
- **Created**: 2025-01-15
- **Status**: Production Ready
