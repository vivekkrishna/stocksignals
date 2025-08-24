---
inclusion: always
---

# Kotlin Code Quality Standards

This steering rule defines the code quality standards and best practices for all Kotlin development in this project. These standards should be applied proactively during code generation and design phases.

## Code Style Standards

### Naming Conventions
- **Classes**: PascalCase (e.g., `BenzingaClient`, `EarningsSignalGenerator`)
- **Functions**: camelCase (e.g., `generateSignal`, `connectToWebSocket`)
- **Variables**: camelCase (e.g., `apiKey`, `focusStocks`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_RETRY_ATTEMPTS`, `DEFAULT_TIMEOUT`)
- **Packages**: lowercase with dots (e.g., `com.benzinga.client`)
- **Files**: PascalCase matching the main class name

### Line Length and Formatting
- **Maximum line length**: 120 characters
- **Indentation**: 4 spaces (no tabs)
- **Package and import statements**: Excluded from line length limits
- **Function parameters**: Break long parameter lists across multiple lines
- **Chain calls**: Break fluent API calls across multiple lines when exceeding line length

### Documentation Standards
- **All public classes**: Must have KDoc comments
- **All public functions**: Must have KDoc with @param and @return documentation
- **Complex private functions**: Should have explanatory comments
- **Business logic**: Include reasoning and context in comments

## Complexity Standards

### Method Complexity
- **Maximum cyclomatic complexity**: 15 per method
- **Maximum method length**: 60 lines
- **Maximum parameter count**: 6 parameters per function
- **Maximum nesting depth**: 4 levels

### Class Organization
- **Maximum functions per class**: 11 functions
- **Single Responsibility**: Each class should have one clear purpose
- **Composition over inheritance**: Prefer composition when possible

## Performance Standards

### Data Structures
- **Primitive arrays**: Use `IntArray`, `DoubleArray` instead of `Array<Int>`, `Array<Double>`
- **Collections**: Use appropriate collection types (List vs Set vs Map)
- **Immutability**: Prefer immutable data structures when possible

### Coroutines Best Practices
- **Avoid GlobalScope**: Use structured concurrency with proper scopes
- **Suspend functions**: Only use suspend modifier when actually suspending
- **Flow vs suspend**: Use Flow for multiple values, suspend functions for single values
- **Exception handling**: Proper error handling in coroutine contexts

## Potential Bug Prevention

### Common Pitfalls
- **When expressions**: Avoid duplicate cases
- **Equals implementation**: Ensure proper equals/hashCode contracts
- **Range expressions**: Validate range boundaries
- **Iterator implementation**: Proper NoSuchElementException handling
- **Null safety**: Leverage Kotlin's null safety features

### Error Handling Patterns
- **Result types**: Use Result<T> for operations that can fail
- **Exception specificity**: Throw specific exception types, not generic Exception
- **Resource management**: Use `use` blocks for resource cleanup
- **Logging**: Include context and structured logging

## Architecture Patterns

### Dependency Injection
- **Constructor injection**: Prefer constructor injection over field injection
- **Interface segregation**: Define focused interfaces
- **Dependency inversion**: Depend on abstractions, not concretions

### Data Classes and Models
- **Immutability**: Make data classes immutable when possible
- **Validation**: Include validation logic in data class constructors
- **Serialization**: Use appropriate serialization annotations

### Testing Standards
- **Test naming**: Use descriptive test names that explain the scenario
- **Given-When-Then**: Structure tests with clear arrange-act-assert sections
- **Mock usage**: Use mocks judiciously, prefer real objects when feasible
- **Test data**: Use meaningful test data, avoid magic numbers

## Code Generation Guidelines

When generating Kotlin code, always:

1. **Apply naming conventions** from the start
2. **Keep methods focused** and within complexity limits
3. **Include proper documentation** for public APIs
4. **Use appropriate data structures** for the use case
5. **Implement proper error handling** patterns
6. **Follow coroutines best practices** for async code
7. **Write testable code** with clear dependencies
8. **Validate inputs** and handle edge cases

## Refactoring Priorities

When refactoring existing code:

1. **Security and potential bugs** (highest priority)
2. **Performance issues** and resource leaks
3. **Complexity reduction** and readability improvements
4. **Style consistency** and formatting
5. **Documentation** and code comments

## Quality Gates

Code should meet these standards before being considered complete:

- ✅ All naming conventions followed
- ✅ No methods exceeding complexity limits
- ✅ Proper error handling implemented
- ✅ Public APIs documented with KDoc
- ✅ Tests written and passing
- ✅ No obvious performance issues
- ✅ Follows established architecture patterns

## Integration with Detekt

These standards align with Detekt static analysis rules. The following Detekt configuration should be used:

```yaml
style:
  MaxLineLength:
    maxLineLength: 120
  FunctionNaming:
    functionPattern: '[a-z][a-zA-Z0-9]*'
  ClassNaming:
    classPattern: '[A-Z][a-zA-Z0-9]*'

complexity:
  ComplexMethod:
    threshold: 15
  LongMethod:
    threshold: 60
  LongParameterList:
    functionThreshold: 6

performance:
  ArrayPrimitive:
    active: true

potential-bugs:
  DuplicateCaseInWhenExpression:
    active: true

coroutines:
  GlobalCoroutineUsage:
    active: true
```

This steering rule ensures proactive application of quality standards during development, reducing the need for reactive fixes later.