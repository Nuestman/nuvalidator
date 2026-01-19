# Security Notes

## Known Vulnerabilities

### xlsx Package (High Severity)

**Package**: `xlsx@^0.18.5`  
**Status**: No fix available  
**Vulnerabilities**:
- **GHSA-4r6h-8v6p-xvw6**: Prototype Pollution in sheetJS
- **GHSA-5pgg-2g8v-p4x9**: SheetJS Regular Expression Denial of Service (ReDoS)

**Mitigation**:
- Input sanitization has been added to `lib/export-utils.ts` to prevent prototype pollution
- All data passed to xlsx is sanitized to remove `__proto__`, `constructor`, and `prototype` properties
- Data is converted to primitives before being passed to xlsx functions
- Filenames are sanitized to prevent path traversal attacks

**Risk Assessment**:
- **Low to Medium Risk**: The Excel export feature is client-side only and receives data from server-side queries
- Data is pre-formatted and validated before reaching xlsx functions
- No direct user input is passed to xlsx without sanitization

**Future Action**:
- Monitor for updates to xlsx package that address these vulnerabilities
- Consider migrating to alternative packages such as:
  - `exceljs` - More actively maintained, better security posture
  - `xlsx-populate` - Alternative Excel library
  - Server-side Excel generation using libraries like `exceljs` on the backend

**Last Updated**: 2025-01-23

