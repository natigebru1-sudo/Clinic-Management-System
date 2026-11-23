import { ServiceModel } from "../models/serviceModel.js";
import { parsePositiveInt } from "../utils/parseID.js";

const parseIdOrRespond = (rawId, res, fieldName = "service ID") => {
  try {
    return parsePositiveInt(rawId, fieldName);
  } catch {
    res.status(400).json({ message: `Invalid ${fieldName}` });
    return null;
  }
};

export class ServiceController {
  static async createService(req, res) {
    try {
      const { clinical_procedure, cost, is_active } = req.body;

      const service = await ServiceModel.createService({
        clinical_procedure,
        cost,
        is_active,
      });

      return res.status(201).json({
        message: "Service created successfully",
        service,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Service already exists" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error creating service:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getAllServices(req, res) {
    try {
      const { is_active } = req.query;
      const filter = is_active !== undefined ? { is_active } : {};

      const services = await ServiceModel.findAll(filter);
      return res.status(200).json({ services });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error fetching services:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async getServiceById(req, res) {
    try {
      const serviceId = parseIdOrRespond(req.params.id, res, "service ID");
      if (!serviceId) return;

      const service = await ServiceModel.findById(serviceId);
      if (!service) {
        return res.status(404).json({ message: "Service not found" });
      }

      return res.status(200).json({ service });
    } catch (error) {
      console.error("Error fetching service by ID:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateService(req, res) {
    try {
      const serviceId = parseIdOrRespond(req.params.id, res, "service ID");
      if (!serviceId) return;

      const updated = await ServiceModel.updateService(serviceId, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Service not found" });
      }

      return res.status(200).json({
        message: "Service updated successfully",
        service: updated,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Service already exists" });
      }
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating service:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async updateServiceStatus(req, res) {
    try {
      const serviceId = parseIdOrRespond(req.params.id, res, "service ID");
      if (!serviceId) return;

      const updated = await ServiceModel.updateStatus(
        serviceId,
        req.body.is_active,
      );
      if (!updated) {
        return res.status(404).json({ message: "Service not found" });
      }

      return res.status(200).json({
        message: "Service status updated successfully",
        service: updated,
      });
    } catch (error) {
      if (
        error.message?.startsWith("Valid ") ||
        error.message?.startsWith("Invalid ")
      ) {
        return res.status(400).json({ message: error.message });
      }
      console.error("Error updating service status:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
