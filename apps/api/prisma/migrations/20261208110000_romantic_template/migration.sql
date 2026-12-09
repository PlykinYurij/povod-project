INSERT INTO templates (id, category_id, title_ru, title_en)
VALUES ('romantic', 'wedding', 'Романтика', 'Romantic');

INSERT INTO template_versions (id, template_id, schema_version, renderer_key, defaults_version, available_for_new_projects)
VALUES ('romantic-v1', 'romantic', 1, 'romantic-v1', 1, true);
