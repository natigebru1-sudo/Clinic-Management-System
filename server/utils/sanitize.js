export const sanitizeUser = (user) => {
  if (!user || typeof user !== "object") {
    return null;
  }

  const { hashed_password, ...safeUser } = user;
  return safeUser;
};

export const sanitizeUsers = (users) => {
  if (!Array.isArray(users)) {
    return [];
  }

  return users.map(sanitizeUser).filter(Boolean);
};
