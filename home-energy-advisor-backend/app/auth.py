from flask import Blueprint, request, jsonify
from .models import user_model
from flask_jwt_extended import create_access_token

auth_bp = Blueprint('auth_bp', __name__)

@auth_bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}

    # Accept minimal payloads by providing sensible defaults
    email = data.get('email')
    password = data.get('password')
    first_name = data.get('firstName') or 'User'
    last_name = data.get('lastName') or 'Guest'

    if not email or not password:
        return jsonify({"msg": "Email and password are required"}), 400

    if '@' not in email:
        return jsonify({"msg": "Invalid email format"}), 400

    if len(password) < 6:
        return jsonify({"msg": "Password must be at least 6 characters long"}), 400

    try:
        user = user_model.create_user(
            first_name=first_name,
            last_name=last_name,
            email=email,
            phone=data.get('phone'),
            password=password
        )

        if user is None:
            return jsonify({"msg": "User with this email already exists"}), 409

        return jsonify({
            "msg": "User created successfully",
            "household_id": int(user['household_id']),
            "user": {
                "firstName": user['firstName'],
                "lastName": user['lastName'],
                "email": user['email'],
                "household_id": int(user['household_id'])
            }
        }), 201
    except RuntimeError as e:
        return jsonify({"msg": str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    
    # Validation
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"msg": "Email and password are required"}), 400
    
    email = data.get('email')
    password = data.get('password')

    user = user_model.find_user_by_email(email)

    # Auto-provision user on first login to simplify onboarding
    if not user:
        try:
            user = user_model.create_user(
                first_name='User',
                last_name='Guest',
                email=email,
                phone=None,
                password=password
            )
        except RuntimeError as e:
            return jsonify({"msg": str(e)}), 500

    if user and user_model.check_password(user, password):
        access_token = create_access_token(
            identity={"email": email, "household_id": int(user['household_id'])}
        )
        return jsonify({
            "access_token": access_token,
            "user": {
                "firstName": user['firstName'],
                "lastName": user['lastName'],
                "email": user['email'],
                "household_id": int(user['household_id'])
            }
        })

    return jsonify({"msg": "Bad email or password"}), 401

@auth_bp.route('/verify', methods=['GET'])
def verify_token():
    """Endpoint to verify if a token is valid."""
    from flask_jwt_extended import jwt_required, get_jwt_identity
    
    @jwt_required()
    def _verify():
        current_user = get_jwt_identity()
        return jsonify({
            "valid": True,
            "user": current_user
        })
    
    return _verify()