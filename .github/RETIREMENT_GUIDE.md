# Project Retirement Guide

This document provides complete instructions for safely retiring a GitHub repository.

## Overview

The Project Retirement workflow is designed to **safely archive** a repository while:
- ✅ Preserving all code, issues, pull requests, and history
- ✅ Making the repository read-only
- ✅ Documenting the retirement decision
- ✅ Notifying stakeholders

**Important:** This process does NOT delete anything. All data remains intact and accessible.

---

## Prerequisites

Before running the retirement workflow, ensure you have:

1. **Admin access** to the repository
2. A **custom PAT (Personal Access Token)** with `repo` scope stored as `REPO_ADMIN_TOKEN` secret
3. Consensus from maintainers that retirement is appropriate

### Setting Up the Required Secret

1. Go to **Settings** > **Secrets and variables** > **Actions**
2. Click **New repository secret**
3. Create a secret named `REPO_ADMIN_TOKEN`
4. Generate a PAT at https://github.com/settings/tokens with:
   - Scope: `repo` (full control of private repositories)
   - Expiration: Set appropriately (or no expiration for long-term use)
5. Paste the token value and save

---

## How to Trigger the Retirement Workflow

### Step 1: Navigate to Actions

1. Go to your repository on GitHub
2. Click the **Actions** tab
3. Find **"Project Retirement"** in the left sidebar

### Step 2: Run the Workflow

1. Click **"Run workflow"**
2. Fill in the required fields:
   - **Reason for retiring**: Explain why the project is being retired
   - **Notify maintainers**: Choose whether to send notifications (default: yes)
3. Click **"Run workflow"**

### Step 3: Monitor Progress

The workflow will:
1. Update the README with a retirement notice
2. Create a retirement documentation issue
3. Notify maintainers via issue comment
4. Archive the repository (final step)

---

## What Happens During Retirement

### 1. README Updated
A prominent notice is added to the top of README.md:

```markdown
## ⚠️ **PROJECT RETIRED** ⚠️

**Retirement Date:** [timestamp]
**Reason:** [provided reason]

This project has been retired and is no longer actively maintained...
```

### 2. Retirement Issue Created
An issue titled "🏁 Project Retired" is created with:
- Retirement date and reason
- Explanation of what retirement means
- Reactivation instructions

### 3. Maintainers Notified
All users with write/admin access are mentioned in a comment on the retirement issue.

### 4. Repository Archived
The repository is archived via GitHub API, making it:
- Read-only (no pushes, issues, or PRs)
- Visible but clearly marked as archived
- Preserved indefinitely

---

## Effects of Archiving

| Feature | Status After Archiving |
|---------|----------------------|
| Code visibility | ✅ Still visible |
| Clone/fork | ✅ Still allowed |
| Push changes | ❌ Blocked |
| Create issues | ❌ Blocked |
| Create PRs | ❌ Blocked |
| CI/CD workflows | ❌ Automatically disabled |
| Deployments | ❌ Cannot be created |
| Settings modification | ❌ Admin-only (unarchive first) |
| Download archives | ✅ Still available |

---

## Reversing the Retirement (Reactivation)

If the project needs to be reactivated:

### Step 1: Unarchive the Repository

1. Go to **Settings** > **Danger Zone**
2. Click **"Unarchive this repository"**
3. Confirm the action

### Step 2: Remove Retirement Notice

1. Clone the repository locally
2. Edit README.md to remove the retirement notice block:
   ```markdown
   <!-- RETIREMENT_NOTICE_START -->
   ... retire content ...
   <!-- RETIREMENT_NOTICE_END -->
   ```
3. Commit and push the changes

### Step 3: Close Retirement Issue

1. Navigate to the "🏁 Project Retired" issue
2. Add a comment explaining the reactivation
3. Close the issue

### Step 4: Re-enable CI/CD

1. Review existing workflow files in `.github/workflows/`
2. Ensure they're properly configured
3. Test by triggering a workflow run

### Step 5: Notify Stakeholders

Create an issue or discussion announcing the reactivation and any new plans.

---

## Security Considerations

### Token Security
- The `REPO_ADMIN_TOKEN` should have minimal required scope (`repo`)
- Rotate the token periodically
- Never commit tokens to the repository
- Use GitHub's secret scanning to detect accidental exposure

### Access Control
- Only repository admins can run the retirement workflow
- The workflow uses separate tokens for different operations
- Archive action requires elevated permissions (hence separate token)

### Audit Trail
- All actions are logged in GitHub Actions
- The retirement issue documents the decision
- README changes are committed with full history

### Data Preservation
- No data is deleted during retirement
- All commits, issues, and PRs remain accessible
- Repository can be unarchived at any time by admins

---

## Manual Alternatives

If you prefer not to use the automated workflow:

### Manual Retirement Steps

1. **Update README**: Manually add retirement notice
2. **Create Issue**: Create "Project Retired" issue manually
3. **Notify Team**: @mention maintainers in the issue
4. **Archive**: Settings > Danger Zone > Archive this repository
5. **Disable Integrations**: 
   - Settings > Pages (disable if active)
   - Settings > Webhooks (review/disable)
   - External CI/CD services (pause configurations)

### Why Use the Automated Workflow?

- ✅ Consistent process every time
- ✅ Automatic documentation
- ✅ Complete audit trail
- ✅ Notifies all maintainers automatically
- ✅ Reduces human error

---

## Best Practices

### Before Retirement
- [ ] Discuss with team/maintainers
- [ ] Document reason for retirement
- [ ] Consider alternatives (transfer ownership, find new maintainer)
- [ ] Backup critical data if needed
- [ ] Notify users/community in advance if possible

### After Retirement
- [ ] Verify README notice is visible
- [ ] Confirm retirement issue exists
- [ ] Check that repository shows "Archived" badge
- [ ] Update any documentation linking to this repo
- [ ] Consider adding deprecation notices to package registries

### For Package Repositories
If your project publishes to npm, PyPI, etc.:
1. Publish a final "deprecated" version
2. Update package metadata with deprecation notice
3. Link to alternative projects if available

---

## Troubleshooting

### Workflow Fails to Archive
**Error**: "Resource not accessible by integration"
**Solution**: Ensure `REPO_ADMIN_TOKEN` secret exists and has `repo` scope

### Cannot Run Workflow on Archived Repo
This is expected behavior. Archived repos cannot run workflows.
To reverse, first unarchive via Settings.

### README Not Updated
Check that the workflow completed the "Commit README changes" step.
Manual update may be needed if push failed.

### Maintainers Not Notified
Verify collaborators have proper permissions.
Notification only works for users with push/admin access.

---

## Additional Resources

- [GitHub Docs: Archiving a repository](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/archiving-a-github-repository)
- [GitHub Docs: About workflow permissions](https://docs.github.com/en/actions/security-guides/automatic-token-authentication)
- [GitHub Docs: Creating encrypted secrets](https://docs.github.com/en/actions/security-guides/encrypted-secrets)

---

## Support

For questions about this retirement process:
1. Review the retirement issue in your repository
2. Contact repository administrators
3. Refer to GitHub documentation linked above
