const express = require("express");
const router = express.Router();
const AppDataSource = require("../config/database");

router.post("/", async (req, res) => {
  try {
    const { facultyNumber, firstName, middleName, lastName, universityId } = req.body;

    if (!facultyNumber || !firstName || !lastName || !universityId) {
      return res.status(400).json({
        error: "Faculty number, first name, last name, and university ID are required",
      });
    }

    const universityRepo = AppDataSource.getRepository("University");
    const university = await universityRepo.findOne({
      where: { id: parseInt(universityId) },
    });

    if (!university) {
      return res.status(404).json({ error: "University not found" });
    }

    const studentRepo = AppDataSource.getRepository("Student");
    const student = studentRepo.create({
      facultyNumber,
      firstName,
      middleName,
      lastName,
      university,
    });

    const savedStudent = await studentRepo.save(student);
    const result = await studentRepo.findOne({
      where: { id: savedStudent.id },
      relations: ["university"],
    });

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const students = await studentRepo.find({
      relations: ["university"],
    });

    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
      relations: ["university"],
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
      const studentId = parseInt(req.params.id);
      const {
          facultyNumber,
          firstName,
          middleName,
          lastName,
          universityId
      } = req.body;

      const studentRepo = AppDataSource.getRepository("Student");
      const universityRepo = AppDataSource.getRepository("University");

      // 1. Find existing student
      const student = await studentRepo.findOne({
          where: { id: studentId },
          relations: ["university"] // include university relationship
      });

      if (!student) {
          return res.status(404).json({ message: "Student not found" });
      }

      // 2. If updating university, validate it exists
      if (universityId !== undefined) {
          const university = await universityRepo.findOne({
              where: { id: universityId }
          });

          if (!university) {
              return res.status(404).json({ message: "University not found" });
          }

          student.university = university;
      }

      // 3. Update only fields that were provided
      if (facultyNumber !== undefined) student.facultyNumber = facultyNumber;
      if (firstName !== undefined) student.firstName = firstName;
      if (middleName !== undefined) student.middleName = middleName;
      if (lastName !== undefined) student.lastName = lastName;

      // 4. Save updated student
      await studentRepo.save(student);

      // 5. Fetch full updated student with relations
      const updatedStudent = await studentRepo.findOne({
          where: { id: studentId },
          relations: ["university"]
      });

      return res.status(200).json(updatedStudent);

  } catch (error) {
      console.error("Error updating student:", error);
      return res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;

router.delete("/:id", async (req, res) => {
    try {
        const studentId = parseInt(req.params.id);

        const studentRepo = AppDataSource.getRepository("Student");

        // 1. Find the student by ID
        const student = await studentRepo.findOne({
            where: { id: studentId }
        });

        if (!student) {
            return res.status(404).json({ error: "Student not found" });
        }

        // 2. Remove the student
        await studentRepo.remove(student);

        // 3. Respond with 204 No Content
        return res.status(204).send();

    } catch (error) {
        console.error("Error deleting student:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
});

