# Deployment Guide

## Overview

This guide explains how to update your existing website without changing its public URL. The key is to reuse your existing canister ID(s) rather than creating new ones.

## Deployment Modes

### Mode 1: Update Existing Canisters (Default)

This is the recommended approach when you want to update your app on the same URL.

**Requirements:**
- Existing canister ID(s) for your frontend/backend
- The canister identity/wallet that controls those canisters

**Steps:**

1. **Configure your existing canister IDs** in `dfx.json`:
   ```json
   {
     "canisters": {
       "backend": {
         "candid": "backend/main.did",
         "type": "motoko",
         "main": "backend/main.mo",
         "canister_id": "YOUR_EXISTING_BACKEND_CANISTER_ID"
       },
       "frontend": {
         "type": "assets",
         "source": ["frontend/dist"],
         "canister_id": "YOUR_EXISTING_FRONTEND_CANISTER_ID"
       }
     }
   }
   ```

2. **Set environment variables** (create `.env` file):
   ```bash
   EXISTING_BACKEND_CANISTER_ID=xxxxx-xxxxx-xxxxx-xxxxx-xxx
   EXISTING_FRONTEND_CANISTER_ID=yyyyy-yyyyy-yyyyy-yyyyy-yyy
   EXISTING_SITE_URL=https://yyyyy-yyyyy-yyyyy-yyyyy-yyy.icp0.io
   ```

3. **Deploy updates**:
   ```bash
   # Build the frontend
   npm run build
   
   # Deploy to existing canisters
   dfx deploy --network ic
   ```

### Mode 2: Deploy to New Canisters

Only use this if you want a completely new deployment with a new URL.

**Steps:**

1. Remove any `canister_id` fields from `dfx.json`
2. Deploy normally:
   ```bash
   dfx deploy --network ic
   ```

This will create new canister IDs and a new public URL.

## Deployment Target Types

### Canister URL (*.icp0.io)

Your site is accessed via the standard Internet Computer URL format:
- Format: `https://<canister-id>.icp0.io`
- Example: `https://yyyyy-yyyyy-yyyyy-yyyyy-yyy.icp0.io`

**Configuration:**
- Set deployment target to "canister" in the Site Details page
- Provide the full canister URL including the `.icp0.io` domain

### Custom Domain

Your site is accessed via a custom domain name that you own:
- Example: `https://myapp.com`

**Requirements:**
- Custom domain must be configured to point to your asset canister
- DNS records must be properly set up
- SSL certificate must be configured

**Configuration:**
- Set deployment target to "custom-domain" in the Site Details page
- Provide your custom domain URL
- Ensure the domain's DNS points to your existing canister ID

## Troubleshooting

### Error: "User already exists"

This means you've already saved configuration for this identity. To update:
1. Use the Site Details page to modify your settings
2. Or remove the existing configuration first using `removeUserInfo`

### Error: "User does not exist"

You need to save your site configuration first:
1. Connect your identity
2. Fill in the Site Details form
3. Click "Save Configuration"

### Error: Missing canister ID

If deployment fails with missing canister ID:
1. Check that `canister_id` is set in `dfx.json` for both frontend and backend
2. Verify the canister IDs are correct
3. Ensure you have control over those canisters with your current identity

### Wrong URL after deployment

If your site appears at a different URL:
1. Verify you're using the correct existing canister IDs
2. Check that you didn't accidentally create new canisters
3. Review the deployment logs for the actual canister IDs used

## Best Practices

1. **Always backup** your canister IDs before making changes
2. **Test locally** with `dfx deploy` before deploying to mainnet
3. **Version control** your `dfx.json` and environment files (but keep `.env` in `.gitignore`)
4. **Document** your canister IDs in a secure location
5. **Verify** the deployment by visiting your existing URL after updates

## Getting Help

If you encounter issues:
1. Check the error message carefully - it will indicate what's missing
2. Review this documentation for the specific error
3. Verify all required configuration values are set
4. Ensure your identity has permission to update the canisters
