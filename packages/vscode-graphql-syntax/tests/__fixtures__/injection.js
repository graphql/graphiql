// gql`query InComment { id }`
const text = 'gql`query InString { id }`';
const doc = gql`query Embedded { before ${fragment} after }`;
const outside = 1;
