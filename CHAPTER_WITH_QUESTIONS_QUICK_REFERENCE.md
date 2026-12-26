# Chapter with Questions API - Quick Reference

## What Was Created

A new unified API endpoint that creates a chapter and multiple questions in a single request.

## Files Created

1. **Service**: `backend/src/services/chapterWithQuestions.service.js`
   - Handles business logic for creating chapter and questions

2. **Validator**: `backend/src/validators/chapterWithQuestions.validators.js`
   - Validates request schema including all content types

3. **Controller**: `backend/src/controllers/chapterWithQuestions.controller.js`
   - Handles HTTP request/response

4. **Route**: `backend/src/routes/admin/chapterWithQuestions.routes.js`
   - Defines the API endpoint

5. **Documentation**: `CHAPTER_WITH_QUESTIONS_API.md`
   - Complete API documentation with examples

## Files Modified

- `backend/src/routes/admin/index.js`
  - Added route registration for the new endpoint

## API Endpoint

```
POST /api/admin/chapters-with-questions
```

## Quick CURL Example

```bash
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subjectId": "YOUR_SUBJECT_ID",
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
  }'
```

## Request Structure

```
POST /api/admin/chapters-with-questions
├── subjectId (required)
├── chapterName (required)
├── chapterCode (optional)
├── chapterDescription (optional)
└── questions (required, array)
    ├── topic (required)
    ├── difficulty (required: easy|medium|hard)
    ├── content (required, array)
    │   ├── type (text|formula|image|table)
    │   └── value/url/headers/rows (depends on type)
    ├── options (required, array 2-8)
    │   └── content (array)
    │       └── type (text|formula|image)
    ├── correctOptionIndex (required)
    └── isActive (optional)
```

## Response Structure

```json
{
  "data": {
    "chapter": { /* chapter object */ },
    "questions": [ /* array of question objects */ ],
    "summary": {
      "chapterId": "...",
      "chapterName": "...",
      "questionsCreated": 5
    }
  }
}
```

## Key Features

✅ Create chapter and questions in one request
✅ Automatic chapter ID assignment to all questions
✅ Support for multiple content types (text, formula, image, table)
✅ Bulk question creation (1-100 questions per request)
✅ Full validation of all inputs
✅ Automatic institute scoping
✅ Soft delete support

## Supported Content Types

### Question Content
- **text**: Plain text (max 5000 chars)
- **formula**: LaTeX math (max 2000 chars)
- **image**: Image with metadata
- **table**: Structured table data

### Option Content
- **text**: Plain text
- **formula**: LaTeX math
- **image**: Image with metadata

## Validation Rules

| Field | Min | Max | Required |
|-------|-----|-----|----------|
| chapterName | 2 | 160 | Yes |
| chapterCode | - | 40 | No |
| chapterDescription | - | 1000 | No |
| topic | 1 | 120 | Yes |
| difficulty | - | - | Yes (easy/medium/hard) |
| content blocks | 1 | 30 | Yes |
| options | 2 | 8 | Yes |
| questions | 1 | 100 | Yes |

## Error Handling

- **400**: Validation error or invalid subject
- **401**: Missing authentication
- **403**: Insufficient permissions
- **500**: Server error

## Testing Steps

1. Get a valid subject ID from your institute
2. Prepare question data with options and answers
3. Send POST request to `/api/admin/chapters-with-questions`
4. Verify chapter and questions are created
5. Check response includes chapter ID and question IDs

## Example Workflow

```bash
# 1. Get subject ID (from admin dashboard or API)
SUBJECT_ID="67a1b2c3d4e5f6g7h8i9j0k1"

# 2. Create chapter with questions
curl -X POST http://127.0.0.1:4000/api/admin/chapters-with-questions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d @request.json

# 3. Response includes:
# - Chapter ID
# - Question IDs
# - Summary of created items
```

## Notes

- Chapter is created first, then questions
- All questions are automatically linked to the created chapter
- If validation fails, entire request is rejected (no partial creation)
- All data is scoped to authenticated user's institute
- Timestamps are in ISO 8601 UTC format
- LaTeX formulas must be valid KaTeX syntax
