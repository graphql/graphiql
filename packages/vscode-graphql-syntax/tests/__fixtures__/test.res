let first = %graphql(`query Single { firstField }`)
let between = 1
let second = %graphql(
  `
  query Multi { secondField }
  `
)
let outside = 2
