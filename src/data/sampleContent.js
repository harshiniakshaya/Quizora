/**
 * Hardcoded technical sample passage for Phase 1 MVP testing.
 * Topic: React Hooks Architecture and Lifecycle
 */
export const SAMPLE_PASSAGE = {
  title: "React Hooks Architecture & Lifecycle",
  topic: "Frontend Development / React",
  content: `React Hooks were introduced in React 16.8 to allow functional components to manage state, side effects, and context without writing class components. 

The useState hook provides stateful value persistence across component re-renders. When state updates occur via the setter function, React schedules a re-render. State initialization can accept an initial value or a lazy initializer function, which executes only during the initial mount phase.

The useEffect hook performs side effects in function components, replacing traditional lifecycle methods such as componentDidMount, componentDidUpdate, and componentWillUnmount. useEffect accepts a callback function and an optional dependencies array. If no array is provided, the effect runs after every render. If an empty array [] is passed, the effect runs only once after the initial render. If dependencies are declared in the array, the effect re-runs whenever any dependency reference changes between renders. Any function returned by the effect callback serves as a cleanup mechanism, executing before re-renders or when the component unmounts.

The useContext hook reads and subscribes to React context, enabling global data sharing without prop drilling. Components consuming context automatically re-render whenever the Context Provider's value changes.

React enforces two fundamental Rules of Hooks: first, Hooks must only be called at the top level of React functions, never inside loops, conditions, or nested functions; second, Hooks must only be called from React function components or custom Hooks. Following these rules ensures React preserves hook state order accurately across successive renders.`
};
