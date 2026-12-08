INSERT INTO templates (id, category_id, title_ru, title_en)
VALUES ('olive-letter', 'wedding', 'Оливковое письмо', 'Olive Letter');

INSERT INTO template_versions (id, template_id, schema_version, renderer_key, defaults_version, available_for_new_projects)
VALUES ('olive-letter-v1', 'olive-letter', 1, 'olive-letter-v1', 1, true);
