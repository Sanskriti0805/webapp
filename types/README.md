# Types Structure

This directory contains all type definitions, constants, and type helpers for the application.

## File Structure

```
types/
├── global.d.ts      # Global type declarations (no imports needed)
├── constants.ts     # Application constants and enums
├── helpers.ts       # Type helpers for constants
├── index.ts         # Main export file
└── README.md        # This file
```

## Usage

### Global Types (Interfaces)
All interfaces are declared globally in `global.d.ts` and are available throughout the application without imports:

```typescript
// ✅ No import needed
const appointment: Appointment = { /* ... */ };
const doctor: Doctor = { /* ... */ };
```

### Constants and Type Helpers
Constants and type helpers need to be imported:

```typescript
// ✅ Import constants
import { APPOINTMENT_STATUS, APPOINTMENT_TYPE } from '@/types';
import { API_ENDPOINTS, TIME_SLOTS } from '@/types';

// ✅ Import type helpers
import type { AppointmentStatusType, PaymentStatusType } from '@/types';

// ✅ Import everything
import * as Types from '@/types';
```

### Type-Safe Usage
Type helpers provide type safety for constants:

```typescript
import type { AppointmentStatusType, PaymentStatusType } from '@/types';

function updateStatus(status: AppointmentStatusType) {
  // Type-safe status updates
}
```

## Best Practices

1. **Global Types**: Use `global.d.ts` for interfaces that are used across the application
2. **Constants**: Use `constants.ts` for all application constants and enum-like values
3. **Type Helpers**: Use `helpers.ts` for type-safe constants
4. **Imports**: Import from the main `index.ts` for clean imports
5. **Type Safety**: Use the provided type helpers for better type safety

## Adding New Types

### Adding a Global Interface
Add to `global.d.ts`:
```typescript
declare global {
  interface NewInterface {
    // ...
  }
}
```

### Adding Constants
Add to `constants.ts`:
```typescript
export const NEW_CONSTANTS = {
  VALUE1: 'value1',
  VALUE2: 'value2'
} as const
```

### Adding Type Helpers
Add to `helpers.ts`:
```typescript
import { NEW_CONSTANTS } from './constants';

export type NewConstantsType = typeof NEW_CONSTANTS[keyof typeof NEW_CONSTANTS];
```

### Adding Constants
Add to `constants.ts`:
```typescript
export const NEW_CONSTANTS = {
  // ...
} as const;
``` 