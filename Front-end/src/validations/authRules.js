export const authRules = {
  fullName: {
    required: "Please enter your name",
    maxLength: { value: 100, message: "Use 100 characters or fewer" },
  },
  email: {
    required: "Please enter your email",
    pattern: {
      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      message: "Enter a valid email address",
    },
  },
  password: {
    required: "Please enter a password",
    minLength: { value: 8, message: "Use at least 8 characters" },
  },
};

export const donationRules = {
  preferredDate: {
    required: "Choose a preferred pickup date",
    validate: (value) =>
      new Date(`${value}T23:59:59`) > new Date() ||
      "Choose a future date",
  },
};
