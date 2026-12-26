import cv2
import numpy as np


class OMRProcessor:
    """Read the Mahapatra Coaching Center 50-question OMR sheet."""

    TEMPLATE_NAME = "mahapatra_50"
    TEMPLATE_WIDTH = 864
    TEMPLATE_HEIGHT = 1152
    ANSWER_X = ((188, 253, 318, 382), (560, 625, 690, 754))
    ANSWER_FIRST_Y = 536
    ANSWER_ROW_STEP = 24.5
    ROLL_X = tuple(np.linspace(115, 340, 10))
    ROLL_FIRST_Y = 245
    ROLL_ROW_STEP = 20.5

    def __init__(self, questions_per_row=25, options_per_question=4, total_questions=50):
        self.questions_per_row = questions_per_row
        self.options_per_question = options_per_question
        self.total_questions = total_questions

    def process_image(self, image_data):
        """Return answers, confidence scores, and the detected roll number."""
        try:
            image = self._decode_image(image_data)
            if image is None:
                return {"success": False, "error": "Failed to read image"}
            sheet = self._rectify_sheet(image)
            gray = cv2.cvtColor(sheet, cv2.COLOR_BGR2GRAY)
            gray = cv2.GaussianBlur(gray, (3, 3), 0)
            answers, confidence_scores = self._read_answers(gray)
            roll_digits, roll_confidence = self._read_roll_number(gray)
            return {
                "success": True,
                "template": self.TEMPLATE_NAME,
                "answers": answers,
                "confidence_scores": confidence_scores,
                "roll_number": "".join(str(d) if d >= 0 else "?" for d in roll_digits),
                "roll_number_digits": roll_digits,
                "roll_number_confidence": roll_confidence,
                "error": None,
            }
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    @staticmethod
    def _decode_image(image_data):
        if isinstance(image_data, bytes):
            return cv2.imdecode(np.frombuffer(image_data, np.uint8), cv2.IMREAD_COLOR)
        return cv2.imread(image_data)

    def _rectify_sheet(self, image):
        """Perspective-correct a photographed sheet using its outer border."""
        height, width = image.shape[:2]
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(gray, 50, 150)
        contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        image_area = float(height * width)
        candidates = []
        for contour in contours:
            area = cv2.contourArea(contour)
            if area < image_area * 0.35:
                continue
            perimeter = cv2.arcLength(contour, True)
            polygon = cv2.approxPolyDP(contour, 0.02 * perimeter, True)
            if len(polygon) == 4 and cv2.isContourConvex(polygon):
                candidates.append((area, polygon.reshape(4, 2).astype(np.float32)))
        if not candidates:
            return cv2.resize(image, (self.TEMPLATE_WIDTH, self.TEMPLATE_HEIGHT))
        corners = self._order_corners(max(candidates, key=lambda item: item[0])[1])
        target = np.array([[0, 0], [self.TEMPLATE_WIDTH - 1, 0],
                           [self.TEMPLATE_WIDTH - 1, self.TEMPLATE_HEIGHT - 1],
                           [0, self.TEMPLATE_HEIGHT - 1]], dtype=np.float32)
        matrix = cv2.getPerspectiveTransform(corners, target)
        return cv2.warpPerspective(image, matrix, (self.TEMPLATE_WIDTH, self.TEMPLATE_HEIGHT))

    @staticmethod
    def _order_corners(points):
        sums = points.sum(axis=1)
        diffs = np.diff(points, axis=1).ravel()
        return np.array([points[np.argmin(sums)], points[np.argmin(diffs)],
                         points[np.argmax(sums)], points[np.argmax(diffs)]], dtype=np.float32)

    def _read_answers(self, gray):
        answers, confidence = [], []
        for column_x in self.ANSWER_X:
            for row in range(25):
                y = self.ANSWER_FIRST_Y + row * self.ANSWER_ROW_STEP
                scores = [self._fill_score(gray, x, y) for x in column_x]
                answer, score = self._select_option(scores)
                answers.append(answer)
                confidence.append(score)
        return answers[:self.total_questions], confidence[:self.total_questions]

    def _read_roll_number(self, gray):
        digits, confidence = [], []
        for x in self.ROLL_X:
            scores = [self._fill_score(gray, x, self.ROLL_FIRST_Y + row * self.ROLL_ROW_STEP)
                      for row in range(10)]
            row, score = self._select_option(scores)
            digits.append(0 if row == 9 else row + 1 if row >= 0 else -1)
            confidence.append(score)
        return digits, confidence

    @staticmethod
    def _select_option(scores):
        order = np.argsort(scores)[::-1]
        best = int(order[0])
        top = float(scores[best])
        second = float(scores[order[1]]) if len(scores) > 1 else 0.0
        if top < 0.28 or top - second < 0.08:
            return -1, 0.0
        return best, min(1.0, max(0.0, (top - second) / max(top, 1e-6)))

    @staticmethod
    def _fill_score(gray, x, y):
        x, y = int(round(x)), int(round(y))
        radius = 6
        roi = gray[max(0, y - radius):min(gray.shape[0], y + radius + 1),
                   max(0, x - radius):min(gray.shape[1], x + radius + 1)]
        return float(np.mean(roi < 110)) if roi.size else 0.0
