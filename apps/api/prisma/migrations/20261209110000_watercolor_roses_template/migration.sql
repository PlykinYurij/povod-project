INSERT INTO templates (id, category_id, title_ru, title_en)
VALUES ('watercolor-roses', 'wedding', 'Акварельные розы', 'Watercolor Roses');

INSERT INTO template_versions (id, template_id, schema_version, renderer_key, defaults_version, available_for_new_projects)
VALUES ('watercolor-roses-v1', 'watercolor-roses', 1, 'watercolor-roses-v1', 1, true);
