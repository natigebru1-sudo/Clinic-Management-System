export const validate = (schemas = {}) => {
  return (req, res, next) => {
    const fieldErrors = {};
    req.validated = req.validated || {};

    for (const key of ["body", "params", "query"]) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(req[key]);
      if (!result.success) {
        const flattened = result.error.flatten().fieldErrors;
        for (const [fieldName, messages] of Object.entries(flattened)) {
          if (messages && messages.length > 0) {
            fieldErrors[fieldName] = messages;
          }
        }
      } else {
        req.validated[key] = result.data;

        if (key === "query") {
          Object.defineProperty(req, "query", {
            value: result.data,
            writable: true,
            enumerable: true,
            configurable: true,
          });
        } else {
          req[key] = result.data;
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).json({
        message: "Validation failed",
        errors: fieldErrors,
      });
    }

    return next();
  };
};
