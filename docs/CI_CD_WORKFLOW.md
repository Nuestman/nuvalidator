# CI/CD Workflow Documentation

This document explains the branch strategy and CI/CD workflow for ChurchMGT.

## Branch Strategy

We use a three-branch workflow to maintain clean separation between development, early feedback, and production:

### 1. `main` Branch
- **Purpose**: Production-ready code
- **Status**: Always stable and deployable
- **Deployment**: Automatically deploys to production environment
- **Protection**: Requires pull request reviews and passing CI checks
- **Merge Source**: Only accepts merges from `development` branch

### 2. `development` Branch
- **Purpose**: Active development and feature integration
- **Status**: Latest development work
- **Deployment**: Can be deployed to development/staging environment
- **Merge Source**: 
  - Accepts merges from feature branches
  - Merged into `main` when ready for production
  - Can sync with `slc` for early feedback features

### 3. `slc` Branch
- **Purpose**: Early user feedback and usage testing (SLC = "Shared Live Copy")
- **Status**: Stable enough for early adopters and testing
- **Deployment**: Deployed to early feedback environment
- **Merge Source**: 
  - Receives stable features from `development`
  - Receives bug fixes from `main` when critical
  - Used for gathering user feedback before full production release

## Workflow Overview

```
feature branch → development → main (production)
                      ↓
                    slc (early feedback)
```

## Standard Workflows

### ⚠️ Important: Local Development Workflow

**All local development work should be done on the `development` branch. Never work directly on `main` locally.**

### Feature Development

1. **Switch to `development` branch** (if not already on it):
   ```bash
   git checkout development
   git pull origin development
   ```

2. **Create feature branch from `development`**:
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Develop and commit**:
   ```bash
   git add .
   git commit -m "feat: description of your feature"
   ```

4. **Push feature branch**:
   ```bash
   git push origin feature/your-feature-name
   ```

5. **Create Pull Request** from `feature/your-feature-name` to `development`

6. **After review and approval, merge into `development`**

7. **Switch back to `development` and pull latest**:
   ```bash
   git checkout development
   git pull origin development
   ```

### Working Directly on Development (Quick Fixes)

For quick fixes or direct development work:

1. **Ensure you're on `development` branch**:
   ```bash
   git checkout development
   git pull origin development
   ```

2. **Make your changes and commit**:
   ```bash
   git add .
   git commit -m "fix: description of fix"
   ```

3. **Push to `development`**:
   ```bash
   git push origin development
   ```

4. **Test in staging environment** (after deployment)

### Merging Development to Main (Production Release) - GitHub Only

**Important: Merging into `main` should only be done via GitHub Pull Requests after testing in staging.**

1. **Verify `development` is tested and ready**:
   - All tests pass
   - Code reviewed
   - Tested in staging environment
   - No critical bugs

2. **Create Pull Request on GitHub** from `development` to `main`

3. **Ensure all CI checks pass**:
   - Branch sync check
   - Merge conflict check
   - PR validation
   - Any other required checks

4. **After review and approval, merge via GitHub** (do not merge locally)

5. **Automatic Sync**: After merging to `main`, GitHub Actions will automatically sync `development` with `main` to keep branches in sync and prevent merge loops.

6. **Tag the release on GitHub** (or locally after pulling):
   ```bash
   git fetch origin
   git checkout main
   git pull origin main
   git tag -a v1.2.0 -m "Release version 1.2.0"
   git push origin v1.2.0
   ```

7. **Switch back to `development`** (should already be synced):
   ```bash
   git checkout development
   ```

### Syncing Features to SLC (Early Feedback)

**Note: This can be done locally or via GitHub PR. For consistency, prefer GitHub PRs.**

Via GitHub PR (Recommended):
1. Create Pull Request from `development` to `slc` on GitHub
2. Review and merge via GitHub

Via Local (Alternative):
1. **Ensure `development` has the features you want to share**:
   ```bash
   git checkout development
   git pull origin development
   ```

2. **Switch to `slc` branch**:
   ```bash
   git checkout slc
   git pull origin slc
   ```

3. **Merge `development` into `slc`**:
   ```bash
   git merge development
   ```

4. **Resolve any conflicts** (if any)

5. **Push to remote**:
   ```bash
   git push origin slc
   ```

6. **Switch back to `development`**:
   ```bash
   git checkout development
   ```

### Syncing Critical Fixes from Main to SLC

**Note: Prefer GitHub PR for this workflow. Only use local if urgent.**

Via GitHub PR (Recommended):
1. Create Pull Request from `main` to `slc` on GitHub
2. Review and merge via GitHub

Via Local (Alternative for Urgent Fixes):
1. **Pull latest `main`** (no need to checkout):
   ```bash
   git fetch origin main
   ```

2. **Switch to `slc` branch**:
   ```bash
   git checkout slc
   git pull origin slc
   ```

3. **Cherry-pick or merge the fix**:
   ```bash
   # Option 1: Cherry-pick specific commit
   git cherry-pick <commit-hash>
   
   # Option 2: Merge main into slc
   git merge origin/main
   ```

4. **Push to remote**:
   ```bash
   git push origin slc
   ```

5. **Switch back to `development`**:
   ```bash
   git checkout development
   ```

## Preventing Merge Conflicts

### GitHub Actions Protection

We use GitHub Actions to prevent common merge issues:

1. **Branch Sync Check**: Ensures branches are synchronized before merging
2. **Merge Conflict Detection**: Checks for conflicts before allowing merges
3. **Automated Branch Update**: Suggests updating branches when they fall behind
4. **Auto Sync Development**: Automatically syncs `development` with `main` after a merge to prevent infinite merge loops

### Best Practices

1. **Always pull latest before merging**:
   ```bash
   git checkout <target-branch>
   git pull origin <target-branch>
   git checkout <source-branch>
   git pull origin <source-branch>
   ```

2. **Rebase feature branches before merging**:
   ```bash
   git checkout feature/your-feature-name
   git rebase development
   ```

3. **Resolve conflicts locally before pushing**:
   - Never force push to protected branches
   - Always test locally after resolving conflicts

4. **Keep branches in sync regularly**:
   - Don't let branches diverge too far
   - Sync `development` with `main` regularly
   - Sync `slc` with `development` when adding new features

## Branch Protection Rules

### Main Branch
- ✅ Requires pull request reviews (at least 1 approval)
- ✅ Requires status checks to pass (CI/CD)
- ✅ Requires branches to be up to date before merging
- ✅ Prevents force pushes
- ✅ Prevents deletion
- ✅ Only allows merges from `development` branch

### Development Branch
- ✅ Requires pull request reviews (at least 1 approval)
- ✅ Requires status checks to pass (CI/CD)
- ⚠️ Allows merges from feature branches
- ✅ Prevents force pushes

### SLC Branch
- ⚠️ Allows direct pushes (for quick fixes)
- ⚠️ Requires status checks to pass
- ✅ Prevents force pushes to main branches

## Deployment Strategy

### Production (Main Branch)
- Automatically deploys to production on merge
- Requires manual approval for critical releases
- Zero-downtime deployment
- Database migrations run automatically
- Rollback available via previous deployment

### Development (Development Branch)
- Automatically deploys to staging environment
- Used for integration testing
- Can be manually deployed to preview environments

### Early Feedback (SLC Branch)
- Deployed to dedicated feedback environment
- Accessible to early adopters and testers
- Separate database instance for safety

## Troubleshooting Common Issues

### "1 commit behind, 1 commit ahead" Issue

This occurs when branches have diverged. To fix:

1. **Update the source branch**:
   ```bash
   git checkout development
   git pull origin development
   git merge main
   git push origin development
   ```

2. **Then merge into target**:
   ```bash
   git checkout main
   git pull origin main
   git merge development
   git push origin main
   ```

### Merge Conflicts

1. **Pull latest from both branches**:
   ```bash
   git checkout <target-branch>
   git pull origin <target-branch>
   git checkout <source-branch>
   git pull origin <source-branch>
   ```

2. **Merge and resolve conflicts**:
   ```bash
   git checkout <target-branch>
   git merge <source-branch>
   # Resolve conflicts in your editor
   git add .
   git commit -m "Merge <source-branch> into <target-branch>"
   ```

3. **Push the resolved merge**:
   ```bash
   git push origin <target-branch>
   ```

### Branch Out of Sync

Use the GitHub Actions workflow to automatically detect and suggest fixes:

1. Check the "Branch Sync Check" workflow in GitHub Actions
2. Follow the suggested commands to sync branches
3. Or manually sync using the workflows above

## Quick Reference Commands

### View branch status
```bash
git branch -a                    # List all branches
git status                       # Check current branch status
git log --oneline --graph --all  # Visualize branch history
```

### Sync local branches with remote
```bash
git fetch origin                 # Fetch all remote branches
git checkout development         # Switch to branch
git pull origin development      # Pull latest changes
```

### Create and switch to new branch
```bash
git checkout development
git pull origin development
git checkout -b feature/new-feature
```

### Merge workflow
```bash
git checkout development         # Target branch
git pull origin development      # Ensure up to date
git merge feature/new-feature    # Merge feature
git push origin development      # Push merged changes
```

## Version Tagging

When releasing to production:

```bash
# Update version in package.json
# Update CHANGELOG.md
git add package.json CHANGELOG.md
git commit -m "chore: bump version to 1.2.0"
git tag -a v1.2.0 -m "Release version 1.2.0"
git push origin main
git push origin v1.2.0
```

## Additional Resources

- [Git Branching Best Practices](https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows)
- [GitHub Flow](https://guides.github.com/introduction/flow/)
- [Semantic Versioning](https://semver.org/)
- [Keep a Changelog](https://keepachangelog.com/)

