# RGES UI development guidelines

Read this file before changing the frontend. Inspect the affected route, component, shared UI, and API contract before editing. Apply these rules to the requested change and preserve existing behavior outside its scope.

## Naming

- Use PascalCase for React components, pages, their files, and folders dedicated to a single component or page. Examples include `Button.jsx`, `Dashboard.jsx`, and `Dashboard/`.
- Use camelCase for functions, variables, and other source files. Examples include `formData`, `requisitionDetails`, and `formatDate.js`.
- Choose names that describe what a value represents or what a function does. Start action functions with a verb, as in `getData`, `handleChange`, `updateData`, and `formatDate`.
- Start boolean variables and boolean-returning functions with a question prefix. Examples include `isOpen`, `hasOpened`, `didOpen`, `canEdit`, and `shouldShowDetails`.

## Component behavior

- Give each function one responsibility. Extract a distinct task into a descriptively named function when the caller needs to perform several tasks.
- Compute derived values, formatting, validation, filters, sorts, and rendering conditions above the JSX return. Keep JSX focused on markup and simple bindings. A one-line state update such as `onClick={() => setIsOpen(true)}` is fine.
- Keep conditional rendering shallow. Use early returns or named conditions for loading, empty, and error states.
- Use the app's existing dialogs, confirmation components, toasts, and inline messages for user feedback. Avoid native browser dialogs such as `alert()`, `confirm()`, and `prompt()`.
- Reuse the same page and form for create and edit flows when they share the same fields and behavior.
- Keep form data shaped like the API payload. Apply required request-only conversions in the submit handler or service where the request is made.
- Preserve backend response fields and nesting. Derive presentation values separately when the UI needs formatted output.
- Keep explanatory comments near the relevant code. Place any temporarily disabled code after the export during development, then remove it and debug logging before delivery.

## Page and component order

Group imports in this order. Keep related imports together and use the project's existing import paths.

1. PropTypes, React, React DOM, React Router, and React Redux
2. Third-party libraries
3. Custom hooks
4. Services and store
5. Utilities, constants, and helpers
6. Components
7. Assets
8. Styles

Keep file-level constants and helpers outside the component when they need no component state. Within the component, use this order when declaration dependencies allow it.

1. Destructure props
2. Read store state with `useSelector` or the app's equivalent
3. Read routing and custom hooks, such as `useNavigate`
4. Declare state and then refs
5. Declare effects, then memoized values
6. Declare event handlers and callbacks, then local helpers
7. Compute remaining derived values
8. Return JSX

Put PropTypes validation after the component definition in JavaScript projects that already use PropTypes, or use typed props in TypeScript. Put exports last.

## Styling and layout

Use the shared app typography. Hanken Grotesk is the target default font. Keep font configuration in the app theme and let pages and components inherit it.

| Element | Default |
| --- | --- |
| Page heading | 18px (`text-lg`) |
| Subheading | 16px (`text-base`) |
| Body text, sidebar text, and button text | 14px (`text-sm`) |
| Field label | 12px (`text-xs`) |
| Icon | 20px |
| Button height | 32px (`h-8`) |
| Margin and padding | 16px (`m-4` and `p-4` as appropriate) |
| Gap between elements | 16px (`gap-4`) |
| Gap between an icon and its text | 8px (`gap-2`) |

Reuse `MainContainer`, `RightContainer`, and `LeftContainer` where available. Otherwise use the closest existing shared layout. Favor normal layout flow, use `z-index` only where layering requires it, and check absolutely or relatively positioned elements at different viewport widths and heights.

## Before handing off a UI change

Check the affected screen at mobile and desktop widths. Run the relevant build and any available checks for the changed behavior. Report anything you could not verify.
