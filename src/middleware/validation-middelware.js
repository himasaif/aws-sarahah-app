import Joi from "joi";
const schema = {
  body: Joi.object({
    username: Joi.string().required(),
    email: Joi.string().required(),
    password: Joi.string().required(),
    age:Joi.number().required(),
  }),

  query: Joi.object({
    id: Joi.string().required(),
  }),
};

export const validationMiddleware = (schema) => {
  return (req, res, next) => {
    try {
      const tasks = [];
      if (schema?.body)   tasks.push(["body",   schema.body.validate(req.body,   { abortEarly:false, stripUnknown:true })]);
      if (schema?.params) tasks.push(["params", schema.params.validate(req.params,{ abortEarly:false, stripUnknown:true })]);
      if (schema?.query)  tasks.push(["query",  schema.query.validate(req.query,  { abortEarly:false, stripUnknown:true })]);

      for (const [key, result] of tasks) {
        if (result.error) {
          const err = new Error("Validation Error");
          err.statusCode = 400;
          err.details = result.error.details?.map(d => d.message) || [];
          return next(err); // ✅ مش api(...)
        }
        if (key === "body")   req.body   = result.value;
        if (key === "params") req.params = result.value;
        if (key === "query")  req.query  = result.value;
      }
      return next();
    } catch (e) { return next(e); }
  };
};
