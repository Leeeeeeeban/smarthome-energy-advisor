from .data_manager import data_manager
import random
from flask_bcrypt import Bcrypt

bcrypt = Bcrypt()

class UserModel:
    _users = {}  # In-memory storage for user data
    _assigned_households = set()

    def create_user(self, first_name, last_name, email, phone, password):
        """Creates a new user with a randomly assigned energy profile."""
        if email in self._users:
            return None  # User already exists

        # --- User Profile Assignment System ---
        available_households = data_manager.get_available_households() - self._assigned_households
        if not available_households:
            raise RuntimeError("No more unique household profiles available to assign.")
        
        assigned_id = int(random.choice(list(available_households)))
        self._assigned_households.add(assigned_id)

        self._users[email] = {
            "firstName": first_name,
            "lastName": last_name,
            "email": email,
            "phone": phone,
            "password_hash": bcrypt.generate_password_hash(password).decode('utf-8'),
            "household_id": int(assigned_id)
        }
        return self._users[email]

    def find_user_by_email(self, email):
        """Finds a user by their email address."""
        return self._users.get(email)

    def check_password(self, user, password):
        """Checks if the provided password matches the stored hash."""
        return bcrypt.check_password_hash(user['password_hash'], password)

# Initialize the user model
user_model = UserModel()