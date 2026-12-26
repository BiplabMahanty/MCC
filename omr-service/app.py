import os
import logging
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import requests
from src.omr_processor import OMRProcessor

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Mahapatra Coaching Center sheet: 50 questions, 25 rows in two columns.
omr_processor = OMRProcessor(
    questions_per_row=25,
    options_per_question=4,
    total_questions=50,
)

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'service': 'omr-processor',
        'timestamp': __import__('datetime').datetime.utcnow().isoformat()
    }), 200

@app.route('/api/omr/process', methods=['POST'])
def process_omr():
    """
    Process OMR sheet image.
    
    Expected JSON:
    {
        "image_url": "https://...",  # URL to download image from
        "questions_count": 50,
        "options_per_question": 4
    }
    
    Returns:
    {
        "success": true,
        "answers": [0, 1, 2, -1, ...],
        "confidence_scores": [0.95, 0.87, ...],
        "error": null
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'image_url' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing image_url'
            }), 400
        
        image_url = data['image_url']
        questions_count = data.get('questions_count', 50)
        options_per_question = data.get('options_per_question', 4)
        
        # Download image from URL
        logger.info(f"Downloading image from {image_url}")
        response = requests.get(image_url, timeout=30)
        response.raise_for_status()
        
        image_data = response.content
        
        if questions_count != 50:
            return jsonify({'success': False, 'error': 'mahapatra_50 template supports exactly 50 questions'}), 400
        
        # Process image
        result = omr_processor.process_image(image_data)
        
        return jsonify(result), 200 if result['success'] else 400
    
    except requests.RequestException as e:
        logger.error(f"Failed to download image: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to download image: {str(e)}'
        }), 400
    except Exception as e:
        logger.error(f"Error processing OMR: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/omr/process-base64', methods=['POST'])
def process_omr_base64():
    """
    Process OMR sheet from base64 encoded image.
    
    Expected JSON:
    {
        "image_base64": "data:image/png;base64,...",
        "questions_count": 50,
        "options_per_question": 4
    }
    
    Returns:
    {
        "success": true,
        "answers": [0, 1, 2, -1, ...],
        "confidence_scores": [0.95, 0.87, ...],
        "error": null
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'image_base64' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing image_base64'
            }), 400
        
        image_base64 = data['image_base64']
        questions_count = data.get('questions_count', 50)
        
        # Remove data URI prefix if present
        if ',' in image_base64:
            image_base64 = image_base64.split(',')[1]
        
        # Decode base64
        import base64
        image_data = base64.b64decode(image_base64)
        
        if questions_count != 50:
            return jsonify({'success': False, 'error': 'mahapatra_50 template supports exactly 50 questions'}), 400
        
        # Process image
        result = omr_processor.process_image(image_data)
        
        return jsonify(result), 200 if result['success'] else 400
    
    except Exception as e:
        logger.error(f"Error processing OMR: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('FLASK_ENV') == 'development'
    app.run(host='0.0.0.0', port=port, debug=debug)
