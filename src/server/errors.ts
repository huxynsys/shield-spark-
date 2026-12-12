/** Thrown when input is invalid. Routes turn it into a 400 with this safe message. */
export class InvalidInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidInputError";
  }
}
