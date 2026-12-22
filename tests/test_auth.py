"""Offline tests for the API's session tokens."""

import secrets
import unittest
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from src.api import auth


class SessionTokenTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        config = patch.multiple(
            auth,
            JWT_SECRET=secrets.token_hex(32),
            JWT_EXPIRATION_HOURS=1,
            ADMIN_ROLE_IDS=[],
            ADMIN_USER_IDS=[],
            GUEST_USER_IDS=[],
            ALLOWED_ROLE_IDS=["member"],
        )
        config.start()
        self.addCleanup(config.stop)
        self.user = {"id": "123", "username": "Member", "discriminator": "0"}

    async def test_session_preserves_member_access(self):
        roles = [{"role_id": "member"}]
        token = auth.create_jwt_token(self.user, roles)
        credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
        user = await auth.get_current_user(credentials)

        self.assertEqual(user.user_id, self.user["id"])
        self.assertEqual(user.roles, roles)
        self.assertTrue(user.has_website_access)
        self.assertFalse(user.is_admin)

    def test_expired_session_returns_401(self):
        with patch.object(auth, "JWT_EXPIRATION_HOURS", -1):
            token = auth.create_jwt_token(self.user)
        with self.assertRaises(HTTPException) as error:
            auth.verify_jwt_token(token)
        self.assertEqual(error.exception.status_code, 401)
        self.assertEqual(error.exception.detail, "Token has expired")

    def test_invalid_sessions_return_401(self):
        with patch.object(auth, "JWT_SECRET", secrets.token_hex(32)):
            old_session = auth.create_jwt_token(self.user)
        for token in ("invalid", old_session):
            with self.assertRaises(HTTPException) as error:
                auth.verify_jwt_token(token)
            self.assertEqual(error.exception.status_code, 401)
            self.assertEqual(error.exception.detail, "Invalid token")
