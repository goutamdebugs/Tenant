import axios from 'axios';

interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
  token_type: string;
  id_token: string;
}

interface GoogleDiscoveryConfig {
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
}

export class GoogleOAuthService {
  private readonly CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
  private readonly CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
  private readonly REDIRECT_URI = process.env.GOOGLE_CALLBACK_URL!;
  private readonly SCOPES = process.env.GOOGLE_SCOPES || 'email profile';

  
  // Google OAuth endpoints (hardcoded as per Google's discovery document)
  private readonly AUTH_URI = 'https://accounts.google.com/o/oauth2/v2/auth';
  private readonly TOKEN_URI = 'https://oauth2.googleapis.com/token';
  private readonly USER_INFO_URI = 'https://www.googleapis.com/oauth2/v2/userinfo';

   constructor() {
    if (!this.CLIENT_ID || !this.CLIENT_SECRET || !this.REDIRECT_URI) {
      console.error(" Google OAuth configuration is missing.");
      throw new Error("Google OAuth configuration is missing.");
    }
  }

  /**
   * Get Google OAuth URL for redirecting user
   */
  getAuthUrl(state?: string): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID,
      redirect_uri: this.REDIRECT_URI,
      response_type: 'code',
      scope: this.SCOPES,
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    });

    if (state) {
      params.append('state', state);
    }

    return `${this.AUTH_URI}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async getTokens(code: string): Promise<GoogleTokenResponse> {
    try {
      const response = await axios.post<GoogleTokenResponse>(
        this.TOKEN_URI,
        {
          code,
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          redirect_uri: this.REDIRECT_URI,
          grant_type: 'authorization_code',
        },
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Google token exchange error:', error.response?.data || error.message);
      throw new Error('Failed to exchange Google authorization code');
    }
  }

  /**
   * Get user info from Google using access token
   */
  async getUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    try {
      const response = await axios.get<GoogleUserInfo>(this.USER_INFO_URI, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      return response.data;
    } catch (error: any) {
      console.error('Google user info error:', error.response?.data || error.message);
      throw new Error('Failed to fetch Google user information');
    }
  }

  /**
   * Complete OAuth callback flow: code → tokens → user info
   */
  async handleGoogleCallback(code: string): Promise<{
    googleId: string;
    email: string;
    name: string;
    picture: string;
  }> {
    const tokenData = await this.getTokens(code);
    const userInfo = await this.getUserInfo(tokenData.access_token);

    return {
      googleId: userInfo.id,
      email: userInfo.email,
      name: userInfo.name,
      picture: userInfo.picture,
    };
  }
}