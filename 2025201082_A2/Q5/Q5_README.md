Q5.html - Data Dictionary & Table-Table Relation Diagram Tool

Problem statement:

Implement a single page Data Dictionary tool for relational databases that reads the table schema definition and table relationships as input (JSON/XML/other) and generates a table–table relation diagram as a glossary. Make this tool usable by providing instructions to the user on how to generate input from their own databases and export HTML/PDF versions of the data dictionary and relation diagram.

Basic usage instructions:
1. Prepare input:
   - Export your database schema as JSON or XML. Include table names, columns, data types, primary/foreign keys, and relationships between tables.
   - Example JSON structure (simplified):
     {
       "tables": [
         {"name": "users", "columns": [{"name":"id","type":"int","pk":true}, ...]},
         {"name": "orders", "columns": [...], "fks": [{"column":"user_id","references":"users.id"}]}
       ]
     }
2. Open `Q5.html` in a browser and use the input upload or paste box to load your schema file.
3. Choose options to render the glossary and the table–table relation diagram.
4. Export the result:
   - Use the page's Export/Print button to create an HTML snapshot.
   - To create a PDF, use the browser Print -> Save as PDF option, or use a built-in "Export PDF" button if available.

