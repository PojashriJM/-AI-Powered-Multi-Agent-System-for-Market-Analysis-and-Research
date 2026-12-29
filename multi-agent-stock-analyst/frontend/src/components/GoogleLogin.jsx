import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL;
function GoogleLoginButton({ onLogin }) {

  const handleSuccess = async (response) => {
    try {
      const result = await axios.post(
        `${API_URL}/auth/google`,
        {
          credential: response.credential
        }
      );

      onLogin(
        result.data.access_token,
        result.data.user
      );

    } catch (error) {
      alert(
        error.response?.data?.detail ||
        "Google login failed"
      );
    }
  };

  return (
    <GoogleLogin
      onSuccess={handleSuccess}
      onError={() => {
        alert("Google sign-in was unsuccessful");
      }}
    />
  );
}

export default GoogleLoginButton;